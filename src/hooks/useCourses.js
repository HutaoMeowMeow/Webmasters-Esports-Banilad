'use client';

import { useEffect, useState } from 'react';
import { courseService } from '../services/courseService';

/**
 * Live courses directory. Returns a loading state, an error message and the
 * list of courses. When Supabase is not configured the list stays empty and
 * `configured` is false so pages can explain why.
 */
export function useCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      setLoading(false);
      return undefined;
    }
    return courseService.subscribeToCourses(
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

  return { courses, loading, error, configured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) };
}