import { useState } from 'react';
import { ArrowRight, BookOpen, GraduationCap } from 'lucide-react';

interface SignInViewProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  errorMessage: string | null;
  signedInEmail?: string | null;
  onReturnToPortal?: () => void;
}

export function SignInView({
  onSignIn,
  signingIn,
  errorMessage,
  signedInEmail,
  onReturnToPortal,
}: SignInViewProps) {
  const [heroFailed, setHeroFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-slate-900 flex flex-col">
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#login"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Alderbrook University
          </a>
          <div className="flex items-center gap-3 shrink-0">
            {onReturnToPortal ? (
              <button
                type="button"
                onClick={onReturnToPortal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void onSignIn()}
                disabled={signingIn}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {signingIn ? 'Signing in...' : 'Sign In'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="login" className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <div className="bg-white border border-slate-200 rounded-xl p-8">
              <p className="text-xs font-medium text-[#1E3A5F] mb-2">
                University Management Portal
              </p>
              <h1
                className="text-3xl font-bold tracking-tight text-slate-900 leading-tight mb-3"
                style={{ textWrap: 'balance' }}
              >
                Sign in to your account
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed mb-7">
                Use your verified Google account to access your Admin, Teacher, or Student workspace.
              </p>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  disabled={signingIn}
                  className="w-full inline-flex items-center justify-center gap-3 px-6 py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {signingIn
                      ? 'Opening Google Sign-In...'
                      : signedInEmail
                        ? 'Switch Google Account'
                        : 'Continue with Google'}
                  </span>
                </button>

                {onReturnToPortal && signedInEmail && (
                  <button
                    type="button"
                    onClick={onReturnToPortal}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Continue as {signedInEmail}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>

              {errorMessage && (
                <p
                  role="alert"
                  className="text-sm text-[#B91C1C] bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 mt-4"
                >
                  {errorMessage}
                </p>
              )}

              <p className="text-xs text-slate-500 mt-6 pt-5 border-t border-slate-100 leading-relaxed">
                Students &amp; Teachers · Access unlocks automatically once an Administrator provisions your institutional email ID.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[320px] lg:min-h-[460px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative">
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
                Academic records · Library catalog · Verified campus access
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Alderbrook University · Academic Management Portal</span>
          <span>Authorized institutional access only</span>
        </div>
      </footer>
    </div>
  );
}
