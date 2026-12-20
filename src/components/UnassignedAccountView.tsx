import { LogOut, RefreshCw } from 'lucide-react';

interface UnassignedAccountViewProps {
  email: string;
  onRetry: () => void;
  onSignOut: () => void;
  busy: boolean;
}

export function UnassignedAccountView({
  email,
  onRetry,
  onSignOut,
  busy,
}: UnassignedAccountViewProps) {
  return (
    <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-8">
        <p className="text-xs font-medium text-[#1E3A5F] mb-2">Alderbrook University</p>
        <h1 className="text-2xl font-semibold text-slate-900 mb-3">
          Account ID Not Provisioned Yet
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed mb-4">
          You are signed in as <span className="font-medium text-slate-900">{email}</span>, but no
          Student or Teacher ID has been linked to this email address yet.
        </p>
        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          Please ask a University Administrator to create an institutional ID using this exact email
          address, then click Refresh Access below.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>{busy ? 'Checking...' : 'Refresh Access'}</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
