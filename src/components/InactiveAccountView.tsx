import { LogOut, ShieldAlert } from 'lucide-react';

interface InactiveAccountViewProps {
  reason: 'inactive' | 'unverified';
  email: string;
  onSignOut: () => void;
}

export function InactiveAccountView({
  reason,
  email,
  onSignOut,
}: InactiveAccountViewProps) {
  const isUnverified = reason === 'unverified';

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-8">
        <div className="flex items-center gap-2 text-[#B91C1C] mb-3">
          <ShieldAlert className="w-5 h-5" aria-hidden="true" />
          <span className="text-xs font-medium">Access Restricted</span>
        </div>
        <h1 className="text-2xl font-semibold text-slate-900 mb-3">
          {isUnverified ? 'Verified Email Required' : 'Account Deactivated'}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          {isUnverified
            ? `Your signed-in account (${email}) does not have a verified email address. Please sign in with a verified Google account to access the portal.`
            : `Your institutional account (${email}) is currently marked inactive. Contact a University Administrator to restore access.`}
        </p>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
