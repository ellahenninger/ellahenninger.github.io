import { useEffect, useRef, useState } from 'react';
import { checkSection, cleanSection, schema } from '../content/schema';
import type { SectionKey } from '../content/types';
import Icon from './Icon';
import { NotConnectedError, actionsPage, startBuild, waitUntilLive } from './github';
import { changedSections } from './store';
import type { CmsState, CmsStore } from './store';

type Step =
  | { name: 'choose' | 'saving' | 'building' | 'live' | 'slow' | 'not-connected' }
  | { name: 'failed'; message: string };

interface PublishDialogProps {
  store: CmsStore;
  state: CmsState;
  onClose: () => void;
  /** Opens a section with something missing */
  onFix: (key: SectionKey) => void;
}

export default function PublishDialog({ store, state, onClose, onFix }: PublishDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const waitingRef = useRef<AbortController | null>(null);
  const [changed] = useState(() => changedSections(state));
  const [skipped, setSkipped] = useState<SectionKey[]>([]);
  const [step, setStep] = useState<Step>({ name: 'choose' });

  const incomplete = changed.filter(key => checkSection(key, cleanSection(key, state.drafts[key])).length > 0);
  const chosen = changed.filter(key => !skipped.includes(key) && !incomplete.includes(key));

  useEffect(() => {
    dialogRef.current?.showModal();
    return () => waitingRef.current?.abort();
  }, []);

  async function publish(keys: SectionKey[]) {
    try {
      setStep({ name: 'saving' });
      const version = await store.publish(keys);
      await startBuild();
      setStep({ name: 'building' });
      waitingRef.current = new AbortController();
      const { signal } = waitingRef.current;
      const isLive = await waitUntilLive(version, signal);
      if (!signal.aborted) setStep({ name: isLive ? 'live' : 'slow' });
    } catch (error) {
      if (error instanceof NotConnectedError) return setStep({ name: 'not-connected' });
      console.error(error);
      const isOurs = error instanceof Error && !('code' in error) && !(error instanceof TypeError);
      setStep({ name: 'failed', message: isOurs ? error.message : 'Publishing did not work. Check your internet connection and try again.' });
    }
  }

  return (
    <dialog
      ref={dialogRef} className="cms-dialog" onClose={onClose} aria-labelledby="publish-title"
      onClick={event => event.target === dialogRef.current && dialogRef.current.close()}
    >
      <div className="cms-dialog-body">
        <h2 id="publish-title">Publish</h2>

        {step.name === 'choose' && (
          <>
            <p>{changed.length > 0 ? 'These parts have changed:' : 'There are no changes since the last time. You can still update the website again, for example if the last update failed.'}</p>
            <ul>
              {changed.map(key => (
                <li key={key}>
                  <label>
                    <input
                      type="checkbox" checked={chosen.includes(key)} disabled={incomplete.includes(key)}
                      onChange={event => setSkipped(event.target.checked ? skipped.filter(other => other !== key) : [...skipped, key])}
                    />
                    {schema[key].title}
                  </label>
                  {incomplete.includes(key) && (
                    <span>Not complete. <button type="button" className="cms-quiet" onClick={() => onFix(key)}>Show what is missing</button></span>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
        <div aria-live="polite">
          {step.name === 'saving' && <p className="cms-working">Saving…</p>}
          {step.name === 'building' && <p className="cms-working">The website is being updated. This takes a few minutes. You can close this window and keep working.</p>}
          {step.name === 'live' && <p className="cms-done"><Icon name="check" />Done. The changes are on the website. If you still see the old version, reload the page.</p>}
          {step.name === 'slow' && <p>This takes longer than usual. <a href={actionsPage} target="_blank" rel="noopener noreferrer" className="text-link">See what GitHub is doing</a></p>}
          {step.name === 'not-connected' && <p>Your changes are ready, but the website cannot be updated from here yet. Add the GitHub key under Settings, then publish again.</p>}
          {step.name === 'failed' && <p className="cms-problem">{step.message}</p>}
        </div>

        <footer>
          <button type="button" className="cms-quiet" onClick={() => dialogRef.current?.close()}>
            {step.name === 'choose' ? 'Cancel' : 'Close'}
          </button>
          {step.name === 'choose' && (
            <button type="button" className="button" disabled={changed.length > 0 && chosen.length === 0} onClick={() => publish(chosen)}>
              {changed.length > 0 ? 'Publish' : 'Update the website'}
            </button>
          )}
          {step.name === 'failed' && <button type="button" className="button" onClick={() => publish(chosen)}>Try again</button>}
          {step.name === 'live' && <a className="button" href="/" target="_blank" rel="noopener noreferrer">Open the website</a>}
        </footer>
      </div>
    </dialog>
  );
}
