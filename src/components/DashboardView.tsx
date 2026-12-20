import { useState } from 'react';
import { ArrowRight, BookOpen, Check, Minus, X } from 'lucide-react';
import type {
  ActivePage,
  CampusStats,
  LibraryBook,
  UniversityAccount,
  UserRole,
} from '../types';
import { formatRoleLabel } from '../lib/validation';

interface DashboardViewProps {
  account: UniversityAccount;
  effectiveRole: UserRole;
  realIsAdmin: boolean;
  stats: CampusStats;
  books: LibraryBook[];
  accountsCount: number;
  loading: boolean;
  seeding: boolean;
  onNavigate: (page: ActivePage) => void;
  onSeedSampleData: () => Promise<void>;
}

const PERMISSION_MATRIX = [
  { feature: 'Create student & teacher IDs', admin: 'yes', student: 'no', teacher: 'no' },
  { feature: 'Add / edit / delete books', admin: 'yes', student: 'no', teacher: 'no' },
  { feature: 'Delete any account', admin: 'yes', student: 'no', teacher: 'no' },
  { feature: 'See dashboard', admin: 'yes', student: 'yes', teacher: 'yes' },
  { feature: 'Edit own information', admin: 'yes', student: 'yes', teacher: 'yes' },
  { feature: 'Delete own account', admin: 'yes', student: 'dash', teacher: 'dash' },
] as const;

function StatusSymbol({ value }: { value: 'yes' | 'no' | 'dash' }) {
  if (value === 'yes') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
        <Check className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Yes</span>
      </span>
    );
  }
  if (value === 'no') {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
        <X className="w-3.5 h-3.5" aria-hidden="true" />
        <span>No</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-400">
      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
      <span className="sr-only">Unavailable</span>
    </span>
  );
}

export function DashboardView({
  account,
  effectiveRole,
  realIsAdmin,
  stats,
  books,
  accountsCount,
  loading,
  seeding,
  onNavigate,
  onSeedSampleData,
}: DashboardViewProps) {
  const [bannerFailed, setBannerFailed] = useState(false);
  const canSeed =
    realIsAdmin &&
    effectiveRole === 'admin' &&
    !loading &&
    books.length === 0 &&
    accountsCount <= 1;

  const recentBooks = books.slice(0, 5);
  const kpis = [
    { label: 'Students', value: stats.totalStudents, detail: 'Registered student IDs' },
    { label: 'Teachers', value: stats.totalTeachers, detail: 'Active faculty IDs' },
    { label: 'Book Titles', value: stats.totalBooks, detail: 'Cataloged library volumes' },
    {
      label: 'Available Copies',
      value: stats.availableCopies,
      detail: `Of ${stats.totalCopies} total copies`,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1E3A5F] mb-1">
            {formatRoleLabel(effectiveRole)} Workspace ·{' '}
            <span className="font-mono tabular-nums">{account.universityId}</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Welcome, {account.fullName.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {account.department}
            {account.programOrTitle ? ` · ${account.programOrTitle}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canSeed && (
            <button
              type="button"
              onClick={() => void onSeedSampleData()}
              disabled={seeding}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {seeding ? 'Loading Samples...' : 'Load Sample Data'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Edit My Profile
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section aria-label="Campus overview metrics">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((item) => (
            <div
              key={item.label}
              className="bg-white border border-slate-200 rounded-xl p-5"
            >
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              {loading ? (
                <div className="h-8 w-16 bg-slate-100 rounded mt-2 animate-pulse" />
              ) : (
                <p className="text-3xl font-semibold text-slate-900 font-mono tabular-nums mt-2">
                  {item.value}
                </p>
              )}
              <p className="text-xs text-slate-500 mt-1.5">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Institutional Split Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Library Catalog</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {effectiveRole === 'admin'
                  ? 'Add, update, or remove volumes in the catalog.'
                  : 'Browse current availability and shelf locations.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('books')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A5F] hover:text-[#162C49] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View Catalog</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-9 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : recentBooks.length === 0 ? (
            <div className="p-10 text-center flex-1 flex flex-col items-center justify-center">
              <BookOpen className="w-8 h-8 text-slate-300 mb-3" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-800">No books in the catalog yet</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                {effectiveRole === 'admin'
                  ? 'Add your first book in the Library Catalog or load sample records above.'
                  : 'Books added by university administrators will appear here.'}
              </p>
              {effectiveRole === 'admin' && (
                <button
                  type="button"
                  onClick={() => onNavigate('books')}
                  className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Library Catalog
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-6">Title</th>
                    <th className="py-2.5 px-4">Shelf</th>
                    <th className="py-2.5 px-6 text-right">Available</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {recentBooks.map((book) => (
                    <tr
                      key={book.id}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                      onClick={() => onNavigate('books')}
                    >
                      <td className="py-3 px-6">
                        <p className="font-medium text-slate-900 truncate max-w-[260px]">
                          {book.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate max-w-[260px]">
                          {book.author} · {book.category}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {book.shelfLocation}
                      </td>
                      <td className="py-3 px-6 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                        <span
                          className={
                            book.availableCopies === 0
                              ? 'text-[#B91C1C] font-medium'
                              : book.availableCopies <= 2
                                ? 'text-[#B45309] font-medium'
                                : 'text-emerald-700 font-medium'
                          }
                        >
                          {book.availableCopies}
                        </span>
                        <span className="text-slate-400"> / {book.totalCopies}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="h-44 bg-slate-100 border-b border-slate-200 relative overflow-hidden">
            {!bannerFailed ? (
              <img
                src="/src/assets/images/campus_courtyard_detail_1797802977272.jpg"
                alt="Alderbrook University stone courtyard colonnade"
                referrerPolicy="no-referrer"
                onError={() => setBannerFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-slate-100 flex items-center justify-center text-xs text-slate-500">
                Alderbrook University Campus
              </div>
            )}
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Your Account Record</h2>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-4 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">University ID</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900">
                    {account.universityId}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Role</dt>
                  <dd className="font-medium text-slate-900">{formatRoleLabel(effectiveRole)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-1.5 border-b border-slate-100">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="text-slate-700 truncate max-w-[200px]">{account.email}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-1.5">
                  <dt className="text-slate-500">
                    {effectiveRole === 'student' ? 'Year' : 'Office'}
                  </dt>
                  <dd className="text-slate-700 truncate max-w-[200px]">
                    {account.officeOrYear || 'Not set'}
                  </dd>
                </div>
              </dl>
            </div>

            {effectiveRole === 'admin' && (
              <div className="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">Manage student &amp; teacher IDs</span>
                <button
                  type="button"
                  onClick={() => onNavigate('accounts')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A5F] hover:text-[#162C49] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>IDs &amp; Accounts</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Role Permissions Reference Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Your Role Permissions</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Highlighted column reflects your active view ({formatRoleLabel(effectiveRole)}).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-6">Feature</th>
                <th
                  className={`py-2.5 px-4 w-28 ${
                    effectiveRole === 'admin' ? 'bg-[#1E3A5F]/5 text-[#1E3A5F] font-semibold' : ''
                  }`}
                >
                  Admin
                </th>
                <th
                  className={`py-2.5 px-4 w-28 ${
                    effectiveRole === 'student' ? 'bg-[#1E3A5F]/5 text-[#1E3A5F] font-semibold' : ''
                  }`}
                >
                  Student
                </th>
                <th
                  className={`py-2.5 px-4 w-28 ${
                    effectiveRole === 'teacher' ? 'bg-[#1E3A5F]/5 text-[#1E3A5F] font-semibold' : ''
                  }`}
                >
                  Teacher
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.feature}>
                  <td className="py-3 px-6 text-slate-800">{row.feature}</td>
                  <td
                    className={`py-3 px-4 ${
                      effectiveRole === 'admin' ? 'bg-[#1E3A5F]/[0.03]' : ''
                    }`}
                  >
                    <StatusSymbol value={row.admin} />
                  </td>
                  <td
                    className={`py-3 px-4 ${
                      effectiveRole === 'student' ? 'bg-[#1E3A5F]/[0.03]' : ''
                    }`}
                  >
                    <StatusSymbol value={row.student} />
                  </td>
                  <td
                    className={`py-3 px-4 ${
                      effectiveRole === 'teacher' ? 'bg-[#1E3A5F]/[0.03]' : ''
                    }`}
                  >
                    <StatusSymbol value={row.teacher} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
