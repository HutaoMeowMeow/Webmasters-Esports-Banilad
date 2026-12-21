import { useEffect, useState } from 'react';
import { isFirebaseConfigured } from '../modules/firebase';
import { subscribeToAnnouncements } from '../modules/newsService';

/**
 * Live announcements feed.
 * @param {boolean} publishedOnly - public pages use true; the admin news
 *   manager uses false so drafts are visible too.
 */
export function useAnnouncements({ publishedOnly = true } = {}) {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return undefined;
    }
    return subscribeToAnnouncements(
      (items) => {
        setAnnouncements(items);
        setLoading(false);
        setError('');
      },
      (snapshotError) => {
        console.error('Could not load announcements', snapshotError);
        setAnnouncements([]);
        setLoading(false);
        setError(snapshotError.message || 'Could not load announcements.');
      },
      { publishedOnly }
    );
  }, [publishedOnly]);

  return { announcements, loading, error, configured: isFirebaseConfigured };
}
