import { HashRouter as Router } from 'react-router-dom';
import { Component, useState } from 'react';
import { TournamentProvider } from './context/TournamentContext';
import { SupabaseAuthProvider } from './context/SupabaseAuthContext';
import { ToastProvider } from './components/ui/Toast';
import EsportsLayout from './components/EsportsLayout';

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

function App() {
  return (
    <ErrorBoundary>
      <SupabaseAuthProvider>
        <TournamentProvider>
          <ToastProvider>
            <Router>
              <EsportsLayout />
            </Router>
          </ToastProvider>
        </TournamentProvider>
      </SupabaseAuthProvider>
    </ErrorBoundary>
  );
}

export default App;