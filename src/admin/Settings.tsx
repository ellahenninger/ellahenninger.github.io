import { useEffect, useState } from 'react';
import { checkGithubKey } from './github';
import { readGithubKey, saveGithubKey } from './store';

export default function Settings() {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [key, setKey] = useState('');
  const [status, setStatus] = useState<{ busy?: boolean; problem?: string; done?: boolean }>({});

  useEffect(() => {
    readGithubKey().then(found => setHasKey(Boolean(found)), () => setHasKey(false));
  }, []);

  async function save() {
    const token = key.trim();
    setStatus({ busy: true });
    try {
      const problem = await checkGithubKey(token);
      if (problem) return setStatus({ problem });
      await saveGithubKey(token);
      setHasKey(true);
      setKey('');
      setStatus({ done: true });
    } catch (error) {
      console.error(error);
      setStatus({ problem: 'The key could not be saved. Check your internet connection and try again.' });
    }
  }

  return (
    <>
      <h1>Settings</h1>
      <h2>Publishing</h2>
      <p>
        {hasKey === null && 'Checking…'}
        {hasKey === true && 'Connected to GitHub. Publishing updates the website.'}
        {hasKey === false && 'Not connected yet. The website needs a key from GitHub to update itself.'}
      </p>
      <form
        className="cms-field"
        onSubmit={event => {
          event.preventDefault();
          void save();
        }}
      >
        <label htmlFor="github-key">{hasKey ? 'Replace the GitHub key' : 'GitHub key'}</label>
        <input id="github-key" type="password" autoComplete="off" value={key} onChange={event => setKey(event.target.value)} aria-describedby="github-key-help" />
        {status.problem && <p className="cms-problem" role="alert">{status.problem}</p>}
        {status.done && <p role="status">Saved.</p>}
        <p className="cms-help" id="github-key-help">
          Use a fine-grained key for this one repository, with only the permission “Actions: read and write”. The guide in docs/cms.md shows the steps.
        </p>
        <button type="submit" className="button" disabled={!key.trim() || status.busy}>{status.busy ? 'Checking…' : 'Save key'}</button>
      </form>
    </>
  );
}
