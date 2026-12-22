'use client';

import { useEffect } from 'react';

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error('Route render error', error);
  }, [error]);

  return (
    <div className="grid min-h-[60vh] place-items-center bg-[#02040d] px-4 py-16 text-center text-slate-100">
      <div className="esports-card max-w-lg p-8">
        <p className="esports-eyebrow">Unexpected error</p>
        <h1 className="mt-2 font-display text-2xl font-black text-white">SOMETHING WENT WRONG</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          This section could not be rendered. Try again, or return to the home page.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-5 py-2.5 text-white hover:bg-[#1d4ed8]"
          >
            Try again
          </button>
          <a
            href="/"
            className="esports-btn inline-flex items-center gap-2 border border-white/15 px-5 py-2.5 text-slate-200 hover:border-[#1e63ff] hover:text-white"
          >
            Back to home
          </a>
        </div>
      </div>
    </div>
  );
}
