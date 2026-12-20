import { useState, type ReactNode } from 'react';
import {
  BookOpen,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import type { ActivePage, UniversityAccount, UserRole } from '../types';
import { formatRoleLabel } from '../lib/validation';

interface AppShellProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  account: UniversityAccount;
  realIsAdmin: boolean;
  effectiveRole: UserRole;
  onPreviewRoleChange: (role: UserRole) => void;
  onShowLoginPage: () => void;
  onSignOut: () => void;
  headerAction?: ReactNode;
  children: ReactNode;
}

const PAGE_LABELS: Record<ActivePage, string> = {
  dashboard: 'Dashboard',
  accounts: 'IDs & Accounts',
  books: 'Library Catalog',
  profile: 'My Profile',
  security: 'Security & Audit',
};

export function AppShell({
  activePage,
  onNavigate,
  account,
  realIsAdmin,
  effectiveRole,
  onPreviewRoleChange,
  onShowLoginPage,
  onSignOut,
  headerAction,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: ActivePage; label: string; icon: typeof LayoutDashboard; show: boolean }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, show: true },
    { id: 'accounts', label: 'IDs & Accounts', icon: Users, show: effectiveRole === 'admin' },
    { id: 'books', label: 'Library Catalog', icon: BookOpen, show: true },
    { id: 'profile', label: 'My Profile', icon: UserCircle, show: true },
    { id: 'security', label: 'Security & Audit', icon: ShieldCheck, show: effectiveRole === 'admin' },
  ];

  const handleNavClick = (page: ActivePage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Alderbrook University
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden text-slate-500 hover:text-slate-900 p-1 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
        {navItems
          .filter((item) => item.show)
          .map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1E3A5F] text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}

        {realIsAdmin && (
          <div className="pt-6 mt-6 border-t border-slate-200 px-3">
            <p className="text-xs font-medium text-slate-500 mb-2">Role View Preview</p>
            <div className="flex flex-col gap-1 bg-slate-100 p-1 rounded-lg">
              {(['admin', 'student', 'teacher'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    onPreviewRoleChange(r);
                    if (r !== 'admin' && (activePage === 'accounts' || activePage === 'security')) {
                      onNavigate('dashboard');
                    }
                  }}
                  className={`px-3 py-1.5 text-xs font-medium text-left rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    effectiveRole === r
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {r === 'admin' ? 'Admin (Actual)' : `Preview ${formatRoleLabel(r)}`}
                </button>
              ))}
            </div>
            {effectiveRole !== 'admin' && (
              <p className="text-[11px] text-slate-500 mt-2 leading-snug">
                Showing restricted UI for {formatRoleLabel(effectiveRole)}. Admin controls are hidden.
              </p>
            )}
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-slate-200 shrink-0">
        <div className="mb-3 px-2">
          <p className="text-sm font-medium text-slate-900 truncate">{account.fullName}</p>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            {formatRoleLabel(effectiveRole)} ·{' '}
            <span className="font-mono tabular-nums">{account.universityId}</span>
          </p>
        </div>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              onShowLoginPage();
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Login Page</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-64 max-w-[80vw] h-full z-50">{sidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap shrink-0">
                Portal
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {PAGE_LABELS[activePage]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">{headerAction}</div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
