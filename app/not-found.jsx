import Link from 'next/link';

export const metadata = {
  title: 'Page Not Found',
  description: 'The requested page could not be found on WEBMASTERS ESPORTS BANILAD.',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center bg-[#02040d] px-4 py-16 text-center text-slate-100">
      <div className="esports-card max-w-lg p-8">
        <p className="esports-eyebrow">404 · Page not found</p>
        <h1 className="mt-2 font-display text-2xl font-black text-white">OFF THE ARENA FLOOR</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          The page you requested does not exist or may have been moved. Return to the home page or
          open Match Center to follow the intramurals.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link
            href="/"
            className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-5 py-2.5 text-white hover:bg-[#1d4ed8]"
          >
            Back to home
          </Link>
          <Link
            href="/standings"
            className="esports-btn inline-flex items-center gap-2 border border-white/15 px-5 py-2.5 text-slate-200 hover:border-[#1e63ff] hover:text-white"
          >
            Open Match Center
          </Link>
        </div>
      </div>
    </div>
  );
}
