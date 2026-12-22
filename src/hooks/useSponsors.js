'use client';

import { useEffect, useState } from 'react';
import { sponsorService } from '../services/sponsorService';

/**
 * Live sponsors feed.
 * @param {boolean} activeOnly - public pages use true so inactive sponsors stay
 *   hidden; the admin sponsor manager uses false to show every record.
 */
export function useSponsors({ activeOnly = false } = {}) {
  const [sponsors, setSponsors] = useState([]);
  const [loading, setLoading] = useState(Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return undefined;
    }
    return sponsorService.subscribeToSponsors(
      (items) => {
        setSponsors(items);
        setLoading(false);
        setError('');
      },
      (snapshotError) => {
        const message = snapshotError?.message || 'Could not load sponsors.';
        // Keep diagnostics in logs; visitors get a friendly public message.
        if (message.includes('not ready') || message.includes('not configured')) {
          console.warn('Sponsors are unavailable:', message);
        } else {
          console.error('Could not load sponsors', snapshotError);
        }
        setSponsors([]);
        setLoading(false);
        setError(
          activeOnly
            ? 'Sponsors are temporarily unavailable. Please try again later.'
            : message
        );
      },
      { activeOnly }
    );
  }, [activeOnly]);

  return { sponsors, loading, error, configured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) };
}
