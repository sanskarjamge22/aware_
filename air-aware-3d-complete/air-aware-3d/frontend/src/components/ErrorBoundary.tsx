import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected UI error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="glass-card rounded-2xl p-8 text-center space-y-3 my-6">
          <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" aria-hidden="true" />
          <h2 className="text-lg font-display font-bold text-white">Something went wrong</h2>
          <p className="text-xs text-slate-300">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-semibold text-xs"
          >
            Recover View
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
