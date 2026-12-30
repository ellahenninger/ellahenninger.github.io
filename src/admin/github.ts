import { readGithubKey } from './store';

const REPOSITORY = 'ellahenninger/ellahenninger.github.io';
const WORKFLOW = 'publish.yml';
const CHECK_EVERY = 10_000;
const GIVE_UP_AFTER = 15 * 60_000;

export const actionsPage = `https://github.com/${REPOSITORY}/actions/workflows/${WORKFLOW}`;

export class NotConnectedError extends Error {}

function callGithub(path: string, token: string, init?: RequestInit) {
  return fetch(`https://api.github.com/repos/${REPOSITORY}${path}`, {
    ...init,
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` },
  });
}

/** Checks that a key can reach the publishing workflow */
export async function checkGithubKey(token: string) {
  const response = await callGithub(`/actions/workflows/${WORKFLOW}`, token);
  if (response.status === 401) return 'GitHub does not accept this key. Copy it again.';
  if (!response.ok) return 'This key cannot reach the website’s repository. Check the steps in the guide.';
  return null;
}

/** Asks GitHub to build the site from the published content */
export async function startBuild() {
  const token = await readGithubKey();
  if (!token) throw new NotConnectedError();
  const response = await callGithub(`/actions/workflows/${WORKFLOW}/dispatches`, token, {
    method: 'POST',
    body: JSON.stringify({ ref: 'main' }),
  });
  if (response.status === 401) throw new Error('The GitHub key has expired. Add a new one under Settings, then publish again.');
  if (!response.ok) throw new Error(`GitHub did not start the update (error ${response.status}). Check the key under Settings.`);
}

/** Waits until the public site shows this version or a later one */
export async function waitUntilLive(version: number, signal: AbortSignal) {
  const end = Date.now() + GIVE_UP_AFTER;
  while (Date.now() < end && !signal.aborted) {
    try {
      const response = await fetch(`/content-version.json?t=${Date.now()}`, { cache: 'no-store', signal });
      if (response.ok && (await response.json()).version >= version) return true;
    } catch {
      // Not there yet
    }
    await new Promise(resolve => setTimeout(resolve, CHECK_EVERY));
  }
  return false;
}
