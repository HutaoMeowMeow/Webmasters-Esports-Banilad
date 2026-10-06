import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { firestore } from './firebase';

const registrationsCollection = () => {
  if (!firestore) {
    throw new Error('Firebase Firestore is not configured.');
  }
  return collection(firestore, 'registrations');
};

// Public intake: OICs submit their department team for organizer review.
// Firestore rules allow anyone to create, but only organizers can read/update.
export const submitRegistration = (payload) =>
  addDoc(registrationsCollection(), {
    ...payload,
    status: 'pending',
    createdAt: serverTimestamp(),
  });

// Organizer-only live feed of every submission, newest first.
export const subscribeToRegistrations = (onData, onError) =>
  onSnapshot(
    query(registrationsCollection(), orderBy('createdAt', 'desc')),
    (snapshot) => {
      onData(snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() })));
    },
    onError
  );

export const updateRegistrationStatus = (registrationId, status, extra = {}) =>
  updateDoc(doc(firestore, 'registrations', registrationId), {
    status,
    reviewedAt: serverTimestamp(),
    ...extra,
  });
