import { collection, doc, getDoc, onSnapshot, runTransaction, setDoc, writeBatch } from 'firebase/firestore';
import { bundledContent } from '../content/bundled';
import { cleanSection, sectionKeys } from '../content/schema';
import type { Content, SectionKey } from '../content/types';
import { db } from './firebase';

const SAVE_DELAY = 900;

export interface CmsState {
  /** False until the drafts have arrived */
  ready: boolean;
  drafts: Content;
  published: Content;
  /** Number of the version published last, or null if nothing was published yet */
  version: number | null;
  /** Sections with changes that are not saved yet */
  unsaved: SectionKey[];
  /** Sections that somebody else saved while they were being edited here */
  conflicts: SectionKey[];
  error: string | null;
}

const isSection = (name: string): name is SectionKey => (sectionKeys as string[]).includes(name);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Sections whose draft differs from the published version */
export function changedSections({ drafts, published }: CmsState) {
  return sectionKeys.filter(key => !same(cleanSection(key, drafts[key]), cleanSection(key, published[key])));
}

/** Keeps the drafts in step with the database: saves edits after a short pause and receives other people's */
export class CmsStore {
  private state: CmsState = {
    ready: false, drafts: bundledContent, published: bundledContent, version: null, unsaved: [], conflicts: [], error: null,
  };
  private listeners = new Set<() => void>();
  /** Marks saves made in this window */
  private session = crypto.randomUUID();
  private revisions = new Map<SectionKey, number>();
  private theirs = new Map<SectionKey, { content: unknown; rev: number }>();
  private hasDraft = new Set<SectionKey>();
  private isInDatabase = new Set<SectionKey>();
  private timer: number | undefined;
  private saving: Promise<void> | null = null;
  private stops: (() => void)[] = [];

  getState = () => this.state;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private update(change: Partial<CmsState>) {
    this.state = { ...this.state, ...change };
    this.listeners.forEach(listener => listener());
  }

  private fail = (error: Error) => {
    console.error(error);
    this.update({ error: 'The connection to the database failed. Check your internet connection.' });
  };

  start() {
    let publishedReady = false;
    let draftsReady = false;
    const check = () => {
      if (publishedReady && draftsReady && !this.state.ready) this.update({ ready: true });
    };

    this.stops = [
      onSnapshot(collection(db, 'published'), snapshot => {
        const published = { ...this.state.published };
        const drafts = { ...this.state.drafts };
        let { version } = this.state;
        for (const { id, data } of snapshot.docs.map(entry => ({ id: entry.id, data: entry.data() }))) {
          if (id === 'meta') version = data.version;
          if (!isSection(id)) continue;
          const content = cleanSection(id, JSON.parse(data.json));
          Object.assign(published, { [id]: content });
          this.isInDatabase.add(id);
          if (!this.hasDraft.has(id) && !this.state.unsaved.includes(id)) Object.assign(drafts, { [id]: content });
        }
        publishedReady = true;
        this.update({ published, drafts, version });
        check();
      }, this.fail),

      onSnapshot(collection(db, 'drafts'), snapshot => {
        for (const change of snapshot.docChanges()) {
          if (isSection(change.doc.id) && change.type !== 'removed') this.receive(change.doc.id, change.doc.data());
        }
        draftsReady = true;
        check();
      }, this.fail),
    ];
  }

  stop() {
    this.stops.forEach(stop => stop());
    window.clearTimeout(this.timer);
  }

  private receive(key: SectionKey, data: Record<string, unknown>) {
    const rev = data.rev as number;
    this.hasDraft.add(key);
    if (data.session === this.session || rev <= (this.revisions.get(key) ?? 0)) return;
    const content = JSON.parse(data.json as string);
    if (this.state.unsaved.includes(key)) {
      this.theirs.set(key, { content, rev });
      this.update({ conflicts: [...new Set([...this.state.conflicts, key])] });
    } else {
      this.revisions.set(key, rev);
      this.update({ drafts: { ...this.state.drafts, [key]: content } });
    }
  }

  edit(key: SectionKey, content: unknown) {
    this.update({
      drafts: { ...this.state.drafts, [key]: content },
      unsaved: [...new Set([...this.state.unsaved, key])],
    });
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.save(), SAVE_DELAY);
  }

  /** Goes back to what visitors see now */
  revert(key: SectionKey) {
    this.edit(key, this.state.published[key]);
  }

  resolve(key: SectionKey, keep: 'mine' | 'theirs') {
    const other = this.theirs.get(key);
    this.theirs.delete(key);
    if (other) this.revisions.set(key, other.rev);
    this.update({ conflicts: this.state.conflicts.filter(entry => entry !== key) });
    if (keep === 'mine') this.edit(key, this.state.drafts[key]);
    else if (other) {
      this.update({
        drafts: { ...this.state.drafts, [key]: other.content },
        unsaved: this.state.unsaved.filter(entry => entry !== key),
      });
    }
  }

  /** Saves everything that is waiting. One save runs at a time. */
  async save(): Promise<void> {
    window.clearTimeout(this.timer);
    if (this.saving) {
      await this.saving;
      return this.save();
    }
    const waiting = this.state.unsaved.filter(key => !this.state.conflicts.includes(key));
    if (waiting.length === 0) return;
    this.saving = this.saveSections(waiting).finally(() => {
      this.saving = null;
    });
    return this.saving;
  }

  private async saveSections(keys: SectionKey[]) {
    try {
      for (const key of keys) {
        const content = this.state.drafts[key];
        const expected = this.revisions.get(key) ?? 0;
        const target = doc(db, 'drafts', key);
        const found = await runTransaction(db, async transaction => {
          const current = await transaction.get(target);
          const rev: number = current.data()?.rev ?? 0;
          if (rev !== expected) return { content: JSON.parse(current.data()!.json), rev };
          transaction.set(target, { json: JSON.stringify(content), rev: rev + 1, session: this.session, savedAt: Date.now() });
          return null;
        });
        if (found) {
          this.theirs.set(key, found);
          this.update({ conflicts: [...new Set([...this.state.conflicts, key])] });
          continue;
        }
        this.revisions.set(key, expected + 1);
        this.hasDraft.add(key);
        // Something may have been typed while this was on its way
        if (this.state.drafts[key] === content) {
          this.update({ unsaved: this.state.unsaved.filter(entry => entry !== key) });
        }
      }
      if (this.state.error) this.update({ error: null });
    } catch (error) {
      console.error(error);
      this.update({ error: 'Your last changes are not saved yet. Trying again…' });
      this.timer = window.setTimeout(() => void this.save(), 5000);
    }
  }

  /** Marks these sections as the public version */
  async publish(keys: SectionKey[]) {
    await this.save();
    if (this.state.unsaved.length > 0) throw new Error('Some changes could not be saved, so nothing was published. Try again in a moment.');
    const version = Date.now();
    const batch = writeBatch(db);
    for (const key of keys) {
      batch.set(doc(db, 'published', key), { json: JSON.stringify(cleanSection(key, this.state.drafts[key])) });
    }
    // The website is built from the database alone, so it always has to hold every section
    for (const key of sectionKeys) {
      if (keys.includes(key) || this.isInDatabase.has(key)) continue;
      batch.set(doc(db, 'published', key), { json: JSON.stringify(cleanSection(key, this.state.published[key])) });
    }
    batch.set(doc(db, 'published', 'meta'), { version });
    await batch.commit();
  }
}

export async function readGithubKey() {
  return (await getDoc(doc(db, 'private', 'github'))).data()?.token as string | undefined;
}

export async function saveGithubKey(token: string) {
  await setDoc(doc(db, 'private', 'github'), { token });
}
