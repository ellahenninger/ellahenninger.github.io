import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { checkSection, cleanSection, schema, sectionKeys } from '../content/schema';
import type { Item } from '../content/schema';
import type { SectionKey } from '../content/types';
import { isDemo } from './config';
import Fields from './Fields';
import { auth } from './firebase';
import Icon from './Icon';
import type { IconName } from './Icon';
import Preview from './Preview';
import type { Device } from './Preview';
import PublishDialog from './PublishDialog';
import Segmented from './Segmented';
import Settings from './Settings';
import { siteAddress, useSiteStatus } from './site';
import { CmsStore, changedSections } from './store';

/** The preview shows tidy content, as it will be published */
function tidy(drafts: ReturnType<CmsStore['getState']>['drafts']) {
  return Object.fromEntries(sectionKeys.map(key => [key, cleanSection(key, drafts[key])])) as unknown as typeof drafts;
}

type View = SectionKey | 'settings';

const addressOf = (view: View) => `/${view}/`;

/** The page in the address, for example /admin/research/. Without one, it is Home. */
function useView(): View {
  const name = useLocation().pathname.split('/')[1];
  return name === 'settings' ? name : sectionKeys.find(key => key === name) ?? 'home';
}

const icons: Record<SectionKey, IconName> = {
  home: 'home', about: 'about', research: 'research', teaching: 'teaching', cv: 'cv', contact: 'contact',
};

export default function Workspace({ user }: { user: User }) {
  const [store] = useState(() => new CmsStore());
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const view = useView();
  const navigate = useNavigate();
  const [device, setDevice] = useState<Device>(() => (window.innerWidth <= 700 ? 'phone' : 'computer'));
  /** Small screens show either the form or the preview */
  const [pane, setPane] = useState<'edit' | 'preview'>('edit');
  const [isPublishing, setIsPublishing] = useState(false);
  const [strictSections, setStrictSections] = useState<SectionKey[]>([]);
  /** Part for which undoing is being confirmed */
  const [reverting, setReverting] = useState<View | null>(null);
  const { drafts, unsaved, conflicts } = state;
  const changed = changedSections(state);
  const [notStarted, setNotStarted] = useState<number | null>(null);
  const siteStatus = useSiteStatus(state.version);
  const site = siteStatus === 'updating' && notStarted === state.version ? 'late' : siteStatus;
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

  // Everything is saved already, so the usual shortcut only saves a little sooner
  useEffect(() => {
    const saveNow = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 's') return;
      event.preventDefault();
      void store.save();
    };
    window.addEventListener('keydown', saveNow);
    return () => window.removeEventListener('keydown', saveNow);
  }, [store]);

  const pageTitle = view === 'settings' ? 'Settings' : schema[view].title;
  useEffect(() => {
    document.title = `${pageTitle} – Edit Ella Henninger`;
  }, [pageTitle]);

  async function leave() {
    await store.save();
    await signOut(auth);
  }

  if (!state.ready) {
    return <main className="cms-message"><p role="status">{state.error ?? 'Loading the content…'}</p></main>;
  }

  const section = view === 'settings' ? null : schema[view];
  const problems = view === 'settings' ? [] : checkSection(view, drafts[view]);

  const status = state.error ? 'error' : hasUnsaved ? 'saving' : changed.length > 0 ? 'draft' : 'published';

  return (
    <div className="cms" data-pane={pane}>
      <header className="cms-top">
        <div className="cms-brand">
          <strong>Ella Henninger</strong>
          {isDemo && <span className="cms-demo">Demo on this computer</span>}
        </div>
        <Segmented
          label="What to show" className="cms-pane-switch" value={pane} onChange={setPane}
          options={[{ value: 'edit', label: 'Edit', icon: 'edit' }, { value: 'preview', label: 'Preview', icon: 'eye' }]}
        />
        <span className="cms-status" role="status" data-status={status}>
          {state.error ?? (hasUnsaved ? 'Saving…' : changed.length > 0 ? 'Draft saved, not published yet' : 'Everything is published')}
        </span>
        <span className="cms-site" role="status" data-site={site}>
          {site === 'updating' && 'Website is updating…'}
          {site === 'live' && <><Icon name="check" />Website is up to date</>}
          {site === 'late' && (
            <button type="button" className="cms-quiet" onClick={() => setIsPublishing(true)}>Website is not updated yet</button>
          )}
        </span>
        <Segmented
          label="Preview size" className="cms-device-switch" value={device} onChange={setDevice}
          options={[{ value: 'computer', label: 'Computer', icon: 'computer' }, { value: 'phone', label: 'Phone', icon: 'phone' }]}
        />
        <button
          type="button" className={changed.length > 0 ? 'button' : 'button cms-idle'}
          disabled={conflicts.length > 0} onClick={() => setIsPublishing(true)}
        >
          Publish
        </button>
      </header>

      <nav className="cms-nav" aria-label="Parts of the website">
        <ul style={{ '--at': view === 'settings' ? undefined : sectionKeys.indexOf(view) } as React.CSSProperties}>
          {sectionKeys.map(key => (
            <li key={key}>
              <Link
                to={addressOf(key)} className={view === key ? 'active' : ''} aria-current={view === key ? 'page' : undefined}
                onClick={event => {
                  event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
                  setReverting(null);
                }}
              >
                <Icon name={icons[key]} />
                {schema[key].title}
                {changed.includes(key) && <span className="cms-dot"><span>changed</span></span>}
              </Link>
            </li>
          ))}
          <li className="cms-nav-end">
            <a href={siteAddress(state.version)} target="_blank" rel="noopener noreferrer"><Icon name="open" />Open website</a>
          </li>
          <li>
            <Link
              to={addressOf('settings')} className={view === 'settings' ? 'active' : ''} aria-current={view === 'settings' ? 'page' : undefined}
              onClick={() => setPane('edit')}
            >
              <Icon name="settings" />Settings
            </Link>
          </li>
          <li><button type="button" title={user.email ?? ''} onClick={leave}><Icon name="leave" />Sign out</button></li>
        </ul>
      </nav>

      <main className="cms-form" key={view}>
        {view === 'settings' || !section ? <Settings /> : (
          <>
            <div className="cms-form-head">
              <h1>{section.title}</h1>
              {changed.includes(view) && !conflicts.includes(view) && (reverting === view ? (
                <span>
                  Undo all changes since the last publish?{' '}
                  <button type="button" className="cms-danger" onClick={() => { store.revert(view); setReverting(null); }}>Yes, undo</button>{' '}
                  <button type="button" className="cms-quiet" onClick={() => setReverting(null)}>Keep</button>
                </span>
              ) : (
                <button type="button" className="cms-quiet" onClick={() => setReverting(view)}>Undo changes</button>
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

      <Preview content={previewContent} page={section?.page ?? '/'} device={device} />

      {isPublishing && (
        <PublishDialog
          store={store} state={state} site={site} onClose={() => setIsPublishing(false)}
          onNotStarted={() => setNotStarted(store.getState().version)}
          onFix={key => {
            setStrictSections([...strictSections, key]);
            setIsPublishing(false);
            setPane('edit');
            navigate(addressOf(key));
          }}
        />
      )}
    </div>
  );
}
