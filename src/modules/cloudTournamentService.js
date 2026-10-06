import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { firestore } from './firebase';

const tournamentDocument = () => doc(firestore, 'tournaments', 'current');

export const stableStringify = (value) => {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
};

export const subscribeToCloudTournament = (onData, onError) => {
  if (!firestore) {
    throw new Error('Firebase Firestore is not configured.');
  }

  return onSnapshot(tournamentDocument(), (snapshot) => {
    if (!snapshot.exists()) {
      onData(null);
      return;
    }

    const tournamentData = { ...snapshot.data() };
    delete tournamentData.updatedAt;
    delete tournamentData.updatedBy;
    onData(tournamentData);
  }, onError);
};

export const saveCloudTournament = (tournamentData, userId) => {
  if (!firestore) {
    throw new Error('Firebase Firestore is not configured.');
  }

  return setDoc(tournamentDocument(), {
    ...tournamentData,
    updatedAt: serverTimestamp(),
    updatedBy: userId,
  });
};
