import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { firebaseConfig, isDemo } from './config';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

if (isDemo) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9299', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8288);
}
