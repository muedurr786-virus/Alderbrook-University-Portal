import { useState } from 'react';
import { BookOpen, Check, GraduationCap, Minus, X } from 'lucide-react';

interface SignInViewProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  errorMessage: string | null;
}

const MATRIX_ROWS = [
  { feature: 'Create student & teacher IDs', admin: 'yes', student: 'no', teacher: 'no' },
  { feature: 'Add / edit / delete books', admin: 'yes', student: 'no', teacher: 'no' },
  { feature: 'Delete any account', admin: 'yes', student: 'no', teacher: 'no' },
  { feature: 'See dashboard', admin: 'yes', student: 'yes', teacher: 'yes' },
  { feature: 'Edit own information', admin: 'yes', student: 'yes', teacher: 'yes' },
  { feature: 'Delete own account', admin: 'yes', student: 'dash', teacher: 'dash' },
] as const;

function CellIcon({ value }: { value: 'yes' | 'no' | 'dash' }) {
  if (value === 'yes') {
    return (
      <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
        <Check className="w-4 h-4" aria-hidden="true" />
        <span className="sr-only">Allowed</span>
      </span>
    );
  }
  if (value === 'no') {
    return (
      <span className="inline-flex items-center gap-1.5 text-slate-400">
        <X className="w-4 h-4" aria-hidden="true" />
        <span className="sr-only">Not allowed</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-slate-400">
      <Minus className="w-4 h-4" aria-hidden="true" />
      <span className="sr-only">Unavailable</span>
    </span>
  );
}

export function SignInView({ onSignIn, signingIn, errorMessage }: SignInViewProps) {
  const [heroFailed, setHeroFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-slate-900 flex flex-col">
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Alderbrook University
          </a>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#overview"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#permissions"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Access Roles
            </a>
            <a
              href="#catalog-info"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Library
            </a>
          </nav>
          <button
            type="button"
            onClick={() => void onSignIn()}
            disabled={signingIn}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {signingIn ? 'Signing in...' : 'Sign In'}
          </button>
        </div>
      </header>

      <main id="overview" className="flex-1">
        <section className="max-w-7xl mx-auto px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#1E3A5F] mb-3">
                Institutional Management System
              </p>
              <h1
                className="text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.15] mb-5"
                style={{ textWrap: 'balance' }}
              >
                Unified academic records, IDs, and library access
              </h1>
              <p className="text-base text-slate-600 leading-relaxed mb-8 max-w-md">
                Sign in with your Google account to open your assigned Admin, Faculty, or Student
                workspace. Permissions are strictly enforced across every record and catalog action.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-4">
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  disabled={signingIn}
                  className="inline-flex items-center justify-center gap-3 px-6 py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{signingIn ? 'Opening Google Sign-In...' : 'Continue with Google'}</span>
                </button>
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="text-sm text-[#B91C1C] bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 mt-2"
                >
                  {errorMessage}
                </p>
              )}

              <p className="text-xs text-slate-500 mt-4 leading-relaxed">
                Students &amp; Teachers · Access unlocks automatically once an Administrator provisions your institutional email ID.
              </p>
            </div>

            <div className="lg:col-span-7 min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative">
              {!heroFailed ? (
                <img
                  src="/src/assets/images/campus_library_hero_1797802977753.jpg"
                  alt="Alderbrook University central reading hall and library atrium"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-500 p-8 text-center">
                  <BookOpen className="w-10 h-10 mb-3 text-[#1E3A5F]" aria-hidden="true" />
                  <p className="text-sm font-medium text-slate-700">Alderbrook University Library</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-transparent p-6">
                <p className="text-sm font-medium text-white">
                  Central Library &amp; Registrar Portal
                </p>
                <p className="text-xs text-slate-200 mt-1">
                  Role-based access · Real-time catalog · Verified identity records
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="permissions" className="border-t border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">
                  Role Permissions Overview
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Access rules are enforced both in the workspace interface and in database security rules.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-5">Feature</th>
                    <th className="py-3 px-5 w-32 text-center">Admin</th>
                    <th className="py-3 px-5 w-32 text-center">Student</th>
                    <th className="py-3 px-5 w-32 text-center">Teacher</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {MATRIX_ROWS.map((row) => (
                    <tr key={row.feature} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5 font-medium text-slate-800">{row.feature}</td>
                      <td className="py-3.5 px-5 text-center">
                        <CellIcon value={row.admin} />
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        <CellIcon value={row.student} />
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        <CellIcon value={row.teacher} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="catalog-info" className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-2">
                Admin Control Center
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Provision structured student and teacher IDs, maintain the library catalog, and manage institutional account lifecycles.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-2">
                Student &amp; Faculty Access
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Check campus overview metrics, search available books by category or shelf code, and keep personal profile details up to date.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-2">
                Protected Profile Data
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Personal contact records are isolated to each account owner and verified administrators. Roles and university IDs cannot be self-modified.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Alderbrook University · Academic Management Portal</span>
          <span>Authorized institutional access only</span>
        </div>
      </footer>
    </div>
  );
}
