import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { firestore } from './firebase';

const requireFirestore = () => {
  if (!firestore) {
    throw new Error('Firebase Firestore is not configured.');
  }
  return firestore;
};

const announcementsCollection = () => collection(requireFirestore(), 'announcements');

const sortNewestFirst = (items) =>
  items.sort((a, b) => {
    const aTime = a.createdAt?.toMillis?.() || 0;
    const bTime = b.createdAt?.toMillis?.() || 0;
    return bTime - aTime;
  });

/**
 * Public feed: published announcements only.
 * Admin feed: every announcement, including drafts.
 * A single-field where() query avoids a composite index requirement.
 */
export const subscribeToAnnouncements = (onData, onError, { publishedOnly = true } = {}) => {
  const ref = publishedOnly
    ? query(announcementsCollection(), where('published', '==', true))
    : query(announcementsCollection());

  return onSnapshot(
    ref,
    (snapshot) => {
      const items = snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }));
      onData(sortNewestFirst(items));
    },
    onError
  );
};

export const createAnnouncement = (payload) =>
  addDoc(announcementsCollection(), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

export const updateAnnouncement = (announcementId, payload) =>
  updateDoc(doc(requireFirestore(), 'announcements', announcementId), {
    ...payload,
    updatedAt: serverTimestamp(),
  });

export const deleteAnnouncement = (announcementId) =>
  deleteDoc(doc(requireFirestore(), 'announcements', announcementId));
