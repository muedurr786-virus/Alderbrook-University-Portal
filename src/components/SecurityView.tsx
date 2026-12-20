import { useMemo, useState } from 'react';
import { RefreshCw, Search, ShieldCheck } from 'lucide-react';
import type { AuditCategory, AuditLogEntry } from '../types';
import { formatRoleLabel } from '../lib/validation';

interface SecurityViewProps {
  logs: AuditLogEntry[];
  loading: boolean;
  adminEmail: string;
  onRefresh: () => Promise<void>;
}

const SAFEGUARDS = [
  {
    title: 'Database access controls',
    detail: 'All reads and writes verify identity, email verification, role, and field-level types in Firestore security rules.',
  },
  {
    title: 'Immutable activity log',
    detail: 'Audit entries are append-only and cannot be edited or deleted by any client session.',
  },
  {
    title: 'Idle session timeout',
    detail: 'Inactive sessions sign out automatically after 15 minutes with a 60-second warning prompt.',
  },
  {
    title: 'Protected destructive actions',
    detail: 'Deleting any account requires typed confirmation, and deleting your own admin account requires fresh Google verification.',
  },
  {
    title: 'Inactive account lockout',
    detail: 'Accounts set to Inactive are blocked from editing profiles or accessing the portal until reactivated.',
  },
  {
    title: 'Input sanitization',
    detail: 'Invisible control characters are stripped before saving, and phone numbers, emails, IDs, and ISBNs are strictly validated.',
  },
];

function formatTimestamp(ts: AuditLogEntry['createdAt']): string {
  if (!ts) return 'Just now';
  try {
    return ts.toDate().toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function SecurityView({
  logs,
  loading,
  adminEmail,
  onRefresh,
}: SecurityViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AuditCategory>('all');
  const [refreshing, setRefreshing] = useState(false);

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return logs.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        entry.actorEmail.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.targetId.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q)
      );
    });
  }, [logs, categoryFilter, searchTerm]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Security &amp; Audit
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor account, catalog, and profile activity alongside active portal safeguards.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={refreshing || loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{refreshing ? 'Refreshing...' : 'Refresh Log'}</span>
        </button>
      </div>

      {/* Active Safeguards Overview */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1E3A5F]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">Active Protections</h2>
          </div>
          <span className="text-xs text-slate-500 truncate">
            Verified session · {adminEmail}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-5">
          {SAFEGUARDS.map((item) => (
            <div key={item.title} className="border-t border-slate-100 pt-3">
              <p className="text-sm font-medium text-slate-900">{item.title}</p>
              <p className="text-xs text-slate-600 leading-relaxed mt-1">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Immutable Audit Log */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search actor, action, target, or summary"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start overflow-x-auto max-w-full">
            {(['all', 'account', 'book', 'profile', 'security'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'all' ? 'All Events' : cat.charAt(0).toUpperCase() + cat.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-9 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-slate-800">No audit entries recorded yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Account changes, book updates, profile edits, and session events appear here automatically.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">Time</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Target</th>
                    <th className="py-3 px-5">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredLogs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-5 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                        {formatTimestamp(entry.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-xs font-medium text-slate-900">{entry.actorEmail}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatRoleLabel(entry.actorRole)} · {entry.category}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {entry.action}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {entry.targetId || '—'}
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-700 min-w-[220px]">
                        {entry.summary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
