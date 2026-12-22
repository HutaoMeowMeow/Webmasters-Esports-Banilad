'use client';

import { useEffect, useState } from 'react';
import { newsService } from '../services/newsService';

/**
 * Live announcements feed.
 * @param {boolean} publishedOnly - public pages use true; the admin news
 *   manager uses false so drafts are visible too.
 */
export function useAnnouncements({ publishedOnly = true } = {}) {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      setLoading(false);
      return undefined;
    }
    return newsService.subscribeToAnnouncements(
      (items) => {
        setAnnouncements(items);
        setLoading(false);
        setError('');
      },
      (snapshotError) => {
        console.error('Could not load announcements', snapshotError);
        setAnnouncements([]);
        setLoading(false);
        setError(
          publishedOnly
            ? 'News is temporarily unavailable. Please try again later.'
            : snapshotError.message || 'Could not load announcements.'
        );
      },
      { publishedOnly }
    );
  }, [publishedOnly]);

  return { announcements, loading, error, configured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) };
}