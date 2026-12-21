import { useEffect, useState } from 'react';
import { isFirebaseConfigured } from '../modules/firebase';
import { subscribeToCourses } from '../modules/courseService';

/**
 * Live courses directory. Returns a loading state, an error message and the
 * list of courses. When Firebase is not configured the list stays empty and
 * `configured` is false so pages can explain why.
 */
export function useCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return undefined;
    }
    return subscribeToCourses(
      (items) => {
        setCourses(items);
        setLoading(false);
        setError('');
      },
      (snapshotError) => {
        console.error('Could not load courses', snapshotError);
        setCourses([]);
        setLoading(false);
        setError(snapshotError.message || 'Could not load the courses directory.');
      }
    );
  }, []);

  return { courses, loading, error, configured: isFirebaseConfigured };
}
