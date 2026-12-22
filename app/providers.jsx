'use client';

import { Component, useEffect } from 'react';
import { TournamentProvider } from '../src/context/TournamentContext';
import { SupabaseAuthProvider } from '../src/context/SupabaseAuthContext';
import { ToastProvider } from '../src/components/ui/Toast';
import EsportsLayout from '../src/components/EsportsLayout';
import ContentProtection from '../src/components/ContentProtection';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled render error', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="grid min-h-screen place-items-center bg-[#050814] px-6 text-center text-slate-200">
          <div>
            <h1 className="font-display text-xl font-black text-white">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-400">
              The page could not be rendered. Reload to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-md bg-[#1e63ff] px-4 py-2 text-xs font-bold text-white hover:bg-[#1d4ed8]"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Preserve old bookmarked `/#/path` links by moving them to clean paths.
// Uses a full navigation so the destination renders with its own server
// metadata (canonical, description, Open Graph) instead of the home page's.
function LegacyHashRedirect() {
  useEffect(() => {
    const redirect = () => {
      const hash = window.location.hash;
      if (!hash.startsWith('#/')) return;
      const cleanPath = hash.slice(1);
      // Only allow same-origin paths, never protocol-relative URLs.
      if (!cleanPath.startsWith('/') || cleanPath.startsWith('//')) return;
      window.location.replace(cleanPath);
    };
    redirect();
    window.addEventListener('hashchange', redirect);
    return () => window.removeEventListener('hashchange', redirect);
  }, []);
  return null;
}

export default function Providers({ children }) {
  return (
    <ErrorBoundary>
      <SupabaseAuthProvider>
        <TournamentProvider>
          <ToastProvider>
            <LegacyHashRedirect />
            <EsportsLayout>{children}</EsportsLayout>
            <ContentProtection />
          </ToastProvider>
        </TournamentProvider>
      </SupabaseAuthProvider>
    </ErrorBoundary>
  );
}
