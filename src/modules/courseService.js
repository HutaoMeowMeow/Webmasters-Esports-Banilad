import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { firestore } from './firebase';

const requireFirestore = () => {
  if (!firestore) {
    throw new Error('Firebase Firestore is not configured.');
  }
  return firestore;
};

const coursesCollection = () => collection(requireFirestore(), 'courses');

// Public directory. Courses are readable by everyone, writable by organizers.
export const subscribeToCourses = (onData, onError) =>
  onSnapshot(
    query(coursesCollection(), orderBy('name')),
    (snapshot) =>
      onData(
        snapshot.docs.map((entry) => ({
          id: entry.id,
          ...entry.data(),
          createdAt: entry.data().createdAt || null,
        }))
      ),
    onError
  );

export const createCourse = (payload) =>
  addDoc(coursesCollection(), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

export const updateCourse = (courseId, payload) =>
  updateDoc(doc(requireFirestore(), 'courses', courseId), {
    ...payload,
    updatedAt: serverTimestamp(),
  });

export const deleteCourse = (courseId) =>
  deleteDoc(doc(requireFirestore(), 'courses', courseId));
