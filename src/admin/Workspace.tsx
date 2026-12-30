import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { checkSection, cleanSection, schema, sectionKeys } from '../content/schema';
import type { Item } from '../content/schema';
import type { SectionKey } from '../content/types';
import { isDemo } from './config';
import Fields from './Fields';
import { auth } from './firebase';
import Preview from './Preview';
import PublishDialog from './PublishDialog';
import Settings from './Settings';
import { CmsStore, changedSections } from './store';

/** The preview shows tidy content, as it will be published */
function tidy(drafts: ReturnType<CmsStore['getState']>['drafts']) {
  return Object.fromEntries(sectionKeys.map(key => [key, cleanSection(key, drafts[key])])) as unknown as typeof drafts;
}

export default function Workspace({ user }: { user: User }) {
  const [store] = useState(() => new CmsStore());
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const [view, setView] = useState<SectionKey | 'settings'>('home');
  const [isPublishing, setIsPublishing] = useState(false);
  const [strictSections, setStrictSections] = useState<SectionKey[]>([]);
  const [reverting, setReverting] = useState(false);
  const { drafts, unsaved, conflicts } = state;
  const changed = changedSections(state);
  const previewContent = useMemo(() => tidy(drafts), [drafts]);

  useEffect(() => {
    store.start();
    return () => store.stop();
  }, [store]);

  const hasUnsaved = unsaved.length > 0;
  useEffect(() => {
    if (!hasUnsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsaved]);

  function show(next: SectionKey | 'settings') {
    setView(next);
    setReverting(false);
    window.scrollTo(0, 0);
  }

  async function leave() {
    await store.save();
    await signOut(auth);
  }

  if (!state.ready) {
    return <main className="cms-message"><p role="status">{state.error ?? 'Loading the content…'}</p></main>;
  }

  const section = view === 'settings' ? null : schema[view];
  const problems = view === 'settings' ? [] : checkSection(view, drafts[view]);

  return (
    <div className="cms">
      <header className="cms-top">
        <strong>Ella Henninger</strong>
        {isDemo && <span className="cms-demo">Demo on this computer</span>}
        <span className="cms-status" role="status">
          {state.error ?? (hasUnsaved ? 'Saving…' : changed.length > 0 ? 'Draft saved, not published yet' : 'Everything is published')}
        </span>
        <button type="button" className="button" disabled={conflicts.length > 0} onClick={() => setIsPublishing(true)}>Publish</button>
      </header>

      <nav className="cms-nav" aria-label="Parts of the website">
        <ul>
          {sectionKeys.map(key => (
            <li key={key}>
              <button type="button" className={view === key ? 'active' : ''} aria-current={view === key ? 'page' : undefined} onClick={() => show(key)}>
                {schema[key].title}
                {changed.includes(key) && <span className="cms-dot"><span>changed</span></span>}
              </button>
            </li>
          ))}
          <li className="cms-nav-end">
            <button type="button" className={view === 'settings' ? 'active' : ''} aria-current={view === 'settings' ? 'page' : undefined} onClick={() => show('settings')}>Settings</button>
          </li>
          <li><button type="button" title={user.email ?? ''} onClick={leave}>Sign out</button></li>
        </ul>
      </nav>

      <main className="cms-form">
        {view === 'settings' || !section ? <Settings /> : (
          <>
            <div className="cms-form-head">
              <h1>{section.title}</h1>
              {changed.includes(view) && !conflicts.includes(view) && (reverting ? (
                <span>
                  Undo all changes since the last publish?{' '}
                  <button type="button" className="cms-danger" onClick={() => { store.revert(view); setReverting(false); }}>Yes, undo</button>{' '}
                  <button type="button" className="cms-quiet" onClick={() => setReverting(false)}>Keep</button>
                </span>
              ) : (
                <button type="button" className="cms-quiet" onClick={() => setReverting(true)}>Undo changes</button>
              ))}
            </div>
            {section.help && <p className="cms-help">{section.help}</p>}
            {conflicts.includes(view) && (
              <div className="cms-conflict" role="alert">
                <p>Somebody else changed this part while you were editing it.</p>
                <button type="button" className="button" onClick={() => store.resolve(view, 'theirs')}>Use their version</button>
                <button type="button" className="cms-quiet" onClick={() => store.resolve(view, 'mine')}>Keep mine and replace theirs</button>
              </div>
            )}
            <Fields
              key={view} fields={section.fields} item={drafts[view] as unknown as Item} problems={problems}
              strict={strictSections.includes(view)} onChange={content => store.edit(view, content)}
            />
          </>
        )}
      </main>

      <Preview content={previewContent} page={section?.page ?? '/'} />

      {isPublishing && (
        <PublishDialog
          store={store} state={state} onClose={() => setIsPublishing(false)}
          onFix={key => {
            setStrictSections([...strictSections, key]);
            setIsPublishing(false);
            show(key);
          }}
        />
      )}
    </div>
  );
}
