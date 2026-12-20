import { Component, type ErrorInfo, type ReactNode } from 'react';
import { FIREBASE_CONSOLE_DATA_URL } from '../lib/firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
  detail: string | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
    isQuotaError: false,
    detail: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'An unexpected error occurred.';
    let detail: string | null = null;
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string | null;
      };
      if (parsed && parsed.error) {
        message = parsed.error;
        detail = `Operation: ${parsed.operationType ?? 'unknown'}${parsed.path ? ` · Path: ${parsed.path}` : ''}`;
      }
    } catch {
      // Plain error message
    }
    const isQuotaError =
      message.includes('Quota exceeded') ||
      message.includes('Free daily read units') ||
      message.includes('Free daily write units');

    return { hasError: true, message, isQuotaError, detail };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8">
            <h1 className="text-xl font-semibold text-slate-900 mb-2">
              {this.state.isQuotaError ? 'Daily Database Quota Reached' : 'Something went wrong'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              {this.state.isQuotaError
                ? 'The free daily database limit has been reached. Quota resets automatically at midnight Pacific.'
                : this.state.message}
            </p>
            {this.state.detail && (
              <p className="text-xs font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mb-5">
                {this.state.detail}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reload Portal
              </button>
              {this.state.isQuotaError && (
                <a
                  href={FIREBASE_CONSOLE_DATA_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Open Database Console
                </a>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
