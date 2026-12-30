import { useEffect, useState } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import Workspace from './Workspace';

type Access = { status: 'checking' | 'signed-out' } | { status: 'editor' | 'refused' | 'failed'; user: User };

async function findAccess(user: User): Promise<Access> {
  try {
    const entry = await getDoc(doc(db, 'editors', (user.email ?? '').toLowerCase()));
    return { status: entry.exists() ? 'editor' : 'refused', user };
  } catch (error) {
    console.error(error);
    return { status: 'failed', user };
  }
}

function SignIn() {
  const [error, setError] = useState('');

  async function signIn() {
    setError('');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, provider);
    } catch (cause) {
      const code = (cause as { code?: string }).code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      console.error(cause);
      setError(code === 'auth/popup-blocked'
        ? 'The browser blocked the sign-in window. Allow pop-ups for this page and try again.'
        : 'Signing in did not work. Please try again.');
    }
  }

  return (
    <main className="cms-message">
      <h1>Edit the website</h1>
      <p>Sign in with the Google account that has access.</p>
      <button type="button" className="button" onClick={signIn}>Sign in with Google</button>
      {error && <p className="cms-problem" role="alert">{error}</p>}
    </main>
  );
}

/** Lets only editors through. The database checks this again for every request. */
export default function Gate() {
  const [access, setAccess] = useState<Access>({ status: 'checking' });

  useEffect(() => {
    let latest = 0;
    return onAuthStateChanged(auth, async user => {
      const current = ++latest;
      const next: Access = user ? await findAccess(user) : { status: 'signed-out' };
      if (current === latest) setAccess(next);
    });
  }, []);

  if (access.status === 'checking') return <main className="cms-message"><p>One moment…</p></main>;
  if (access.status === 'signed-out') return <SignIn />;
  if (access.status === 'editor') return <Workspace key={access.user.uid} user={access.user} />;

  return (
    <main className="cms-message">
      <h1>{access.status === 'refused' ? 'No access' : 'No connection'}</h1>
      <p>
        {access.status === 'refused'
          ? `${access.user.email} is not on the list of editors.`
          : 'The list of editors could not be read. Check your internet connection and reload the page.'}
      </p>
      <button type="button" className="button" onClick={() => signOut(auth)}>Use another account</button>
    </main>
  );
}
