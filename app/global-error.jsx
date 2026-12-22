'use client';

export default function GlobalError({ error: _error, reset }) {
  return (
    <html lang="en">
      <body className="bg-[#02040d] text-slate-100">
        <div className="grid min-h-screen place-items-center px-4 text-center">
          <div className="max-w-lg rounded-2xl border border-slate-800 bg-slate-950 p-8">
            <h1 className="font-display text-xl font-black text-white">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-400">
              The application encountered an unexpected error. Reload or try again.
            </p>
            <button
              type="button"
              onClick={() => reset()}
              className="mt-4 rounded-md bg-[#1e63ff] px-4 py-2 text-xs font-bold text-white hover:bg-[#1d4ed8]"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
