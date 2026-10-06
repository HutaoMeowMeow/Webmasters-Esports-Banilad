import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { firestore } from './firebase';

const requireFirestore = () => {
  if (!firestore) {
    throw new Error('Firebase Firestore is not configured.');
  }
  return firestore;
};

// Called on every sign-in: keeps a lightweight directory of known accounts
// so organizers can grant access without asking anyone for their UID.
export const upsertUserProfile = (uid, email) =>
  setDoc(
    doc(requireFirestore(), 'users', uid),
    { email: email || '', lastSignInAt: serverTimestamp() },
    { merge: true }
  );

// Organizer-only live feeds.
export const subscribeToDirectory = (onData, onError) =>
  onSnapshot(
    query(collection(requireFirestore(), 'users'), orderBy('email')),
    (snapshot) => onData(snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }))),
    onError
  );

export const subscribeToOrganizers = (onData, onError) =>
  onSnapshot(
    collection(requireFirestore(), 'organizers'),
    (snapshot) => onData(snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }))),
    onError
  );

export const grantOrganizer = (uid, email) =>
  setDoc(doc(requireFirestore(), 'organizers', uid), {
    email: email || '',
    role: 'organizer',
    addedAt: serverTimestamp(),
  });

export const revokeOrganizer = (uid) =>
  deleteDoc(doc(requireFirestore(), 'organizers', uid));
