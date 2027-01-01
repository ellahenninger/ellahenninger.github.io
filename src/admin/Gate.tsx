import { useEffect, useState } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import Welcome from './Welcome';
import Workspace from './Workspace';

type Access =
  | { status: 'checking' | 'signed-out' }
  | { status: 'refused' | 'failed'; user: User }
  | { status: 'editor'; user: User; name: string };

/** Remembers in this tab who was welcomed, so that reloading goes straight back to work */
const welcomedKey = 'cms-welcomed';

async function findAccess(user: User): Promise<Access> {
  try {
    const entry = await getDoc(doc(db, 'editors', (user.email ?? '').toLowerCase()));
    if (!entry.exists()) return { status: 'refused', user };
    const { name } = entry.data();
    return { status: 'editor', user, name: typeof name === 'string' ? name.trim() : '' };
  } catch (error) {
    console.error(error);
    return { status: 'failed', user };
  }
}

function GoogleLogo() {
  return (
    <svg className="cms-google" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M47 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" />
      <path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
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
      <button type="button" className="button cms-google-button" onClick={signIn}><GoogleLogo />Sign in with Google</button>
      {error && <p className="cms-problem" role="alert">{error}</p>}
    </main>
  );
}

/** Lets only editors through. The database checks this again for every request. */
export default function Gate() {
  const [access, setAccess] = useState<Access>({ status: 'checking' });
  const [welcomed, setWelcomed] = useState(() => sessionStorage.getItem(welcomedKey));

  useEffect(() => {
    let latest = 0;
    return onAuthStateChanged(auth, async user => {
      const current = ++latest;
      if (!user) {
        sessionStorage.removeItem(welcomedKey);
        setWelcomed(null);
      }
      const next: Access = user ? await findAccess(user) : { status: 'signed-out' };
      if (current === latest) setAccess(next);
    });
  }, []);

  if (access.status === 'checking') return <main className="cms-message"><p>One moment…</p></main>;
  if (access.status === 'signed-out') return <SignIn />;
  if (access.status === 'editor') {
    const { user, name } = access;
    if (welcomed === user.uid) return <Workspace key={user.uid} user={user} />;
    return (
      <Welcome
        key={user.uid} user={user} name={name}
        onContinue={() => {
          sessionStorage.setItem(welcomedKey, user.uid);
          setWelcomed(user.uid);
        }}
      />
    );
  }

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
