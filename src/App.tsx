import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import type {
  AccountFormInput,
  ActivePage,
  AuditLogEntry,
  BookFormInput,
  CampusStats,
  LibraryBook,
  ProfileFormInput,
  UniversityAccount,
  UserRole,
} from './types';
import { auth, googleProvider } from './lib/firebase';
import {
  createLibraryBook,
  createUniversityAccount,
  deleteLibraryBook,
  deleteUniversityAccount,
  fetchAllAccounts,
  fetchAuditLogs,
  fetchBooks,
  fetchCampusStats,
  logAuditEvent,
  reauthenticateCurrentUser,
  resolveUserSession,
  seedSampleUniversityRecords,
  syncCampusStats,
  unlinkAccountUid,
  updateAccountAsAdmin,
  updateLibraryBook,
  updateOwnProfile,
} from './lib/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SignInView } from './components/SignInView';
import { UnassignedAccountView } from './components/UnassignedAccountView';
import { InactiveAccountView } from './components/InactiveAccountView';
import { ConfirmModal } from './components/ConfirmModal';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { AccountsView } from './components/AccountsView';
import { BooksView } from './components/BooksView';
import { ProfileView } from './components/ProfileView';
import { SecurityView } from './components/SecurityView';

const EMPTY_STATS: CampusStats = {
  totalStudents: 0,
  totalTeachers: 0,
  totalBooks: 0,
  totalCopies: 0,
  availableCopies: 0,
  updatedAt: null,
};

const IDLE_TIMEOUT_MS = 15 * 60 * 1000;
const IDLE_WARNING_MS = 60 * 1000;

function PortalApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [realIsAdmin, setRealIsAdmin] = useState(false);
  const [previewRole, setPreviewRole] = useState<UserRole>('admin');
  const [currentAccount, setCurrentAccount] = useState<UniversityAccount | null>(null);
  const [accounts, setAccounts] = useState<UniversityAccount[]>([]);
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [stats, setStats] = useState<CampusStats>(EMPTY_STATS);
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [loadingSession, setLoadingSession] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [idleWarningOpen, setIdleWarningOpen] = useState(false);
  const [showLoginPage, setShowLoginPage] = useState(false);
  const [runtimeError, setRuntimeError] = useState<Error | null>(null);

  const warningTimerRef = useRef<number | null>(null);
  const logoutTimerRef = useRef<number | null>(null);

  if (runtimeError) {
    throw runtimeError;
  }

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3500);
  }, []);

  const refreshAuditLogs = useCallback(async () => {
    setLoadingAudit(true);
    try {
      const logs = await fetchAuditLogs();
      setAuditLogs(logs);
    } catch (err) {
      console.warn('Could not refresh audit logs:', err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingAudit(false);
    }
  }, []);

  const loadWorkspaceData = useCallback(async (isAdminUser: boolean) => {
    setLoadingData(true);
    try {
      const [loadedBooks, loadedStats] = await Promise.all([
        fetchBooks(),
        fetchCampusStats(),
      ]);
      setBooks(loadedBooks);

      if (isAdminUser) {
        const [loadedAccounts, loadedLogs] = await Promise.all([
          fetchAllAccounts(),
          fetchAuditLogs().catch(() => [] as AuditLogEntry[]),
        ]);
        setAccounts(loadedAccounts);
        setAuditLogs(loadedLogs);
        const computed: CampusStats = {
          totalStudents: loadedAccounts.filter((a) => a.role === 'student').length,
          totalTeachers: loadedAccounts.filter((a) => a.role === 'teacher').length,
          totalBooks: loadedBooks.length,
          totalCopies: loadedBooks.reduce((sum, b) => sum + b.totalCopies, 0),
          availableCopies: loadedBooks.reduce((sum, b) => sum + b.availableCopies, 0),
          updatedAt: null,
        };
        setStats(computed);
        if (!loadedStats) {
          await syncCampusStats(loadedAccounts, loadedBooks);
        }
      } else {
        setAccounts([]);
        setAuditLogs([]);
        setStats(
          loadedStats ?? {
            totalStudents: 0,
            totalTeachers: 0,
            totalBooks: loadedBooks.length,
            totalCopies: loadedBooks.reduce((sum, b) => sum + b.totalCopies, 0),
            availableCopies: loadedBooks.reduce((sum, b) => sum + b.availableCopies, 0),
            updatedAt: null,
          }
        );
      }
    } catch (err) {
      setRuntimeError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setLoadingData(false);
    }
  }, []);

  const bootstrapSession = useCallback(
    async (user: User) => {
      setLoadingSession(true);
      setAuthError(null);
      try {
        const session = await resolveUserSession(user);
        setRealIsAdmin(session.isAdminUser);
        setCurrentAccount(session.account);
        setPreviewRole(session.isAdminUser ? 'admin' : session.account?.role ?? 'student');
        if (session.account && (session.account.status === 'active' || session.isAdminUser)) {
          await loadWorkspaceData(session.isAdminUser);
        }
      } catch (err) {
        setRuntimeError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setLoadingSession(false);
        setAuthReady(true);
      }
    },
    [loadWorkspaceData]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user) {
        void bootstrapSession(user);
      } else {
        setRealIsAdmin(false);
        setCurrentAccount(null);
        setAccounts([]);
        setBooks([]);
        setAuditLogs([]);
        setStats(EMPTY_STATS);
        setActivePage('dashboard');
        setPreviewRole('admin');
        setIdleWarningOpen(false);
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [bootstrapSession]);

  const clearIdleTimers = useCallback(() => {
    if (warningTimerRef.current !== null) {
      window.clearTimeout(warningTimerRef.current);
      warningTimerRef.current = null;
    }
    if (logoutTimerRef.current !== null) {
      window.clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }
  }, []);

  const resetIdleTimers = useCallback(() => {
    clearIdleTimers();
    setIdleWarningOpen(false);
    if (!auth.currentUser) return;

    warningTimerRef.current = window.setTimeout(() => {
      setIdleWarningOpen(true);
    }, IDLE_TIMEOUT_MS - IDLE_WARNING_MS);

    logoutTimerRef.current = window.setTimeout(() => {
      const role = realIsAdmin ? 'admin' : currentAccount?.role ?? 'student';
      void logAuditEvent({
        actorRole: role,
        category: 'security',
        action: 'idle_timeout_signout',
        targetId: currentAccount?.universityId ?? '',
        summary: 'Session automatically signed out after 15 minutes of inactivity.',
      }).finally(() => {
        void signOut(auth);
      });
    }, IDLE_TIMEOUT_MS);
  }, [clearIdleTimers, currentAccount?.role, currentAccount?.universityId, realIsAdmin]);

  useEffect(() => {
    if (!firebaseUser) {
      clearIdleTimers();
      return;
    }

    resetIdleTimers();
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'scroll'];
    const handleActivity = () => {
      if (!idleWarningOpen) {
        resetIdleTimers();
      }
    };
    events.forEach((ev) => window.addEventListener(ev, handleActivity, { passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, handleActivity));
      clearIdleTimers();
    };
  }, [firebaseUser, idleWarningOpen, resetIdleTimers, clearIdleTimers]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setShowLoginPage(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Could not complete Google Sign-In. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    clearIdleTimers();
    setIdleWarningOpen(false);
    await signOut(auth);
  };

  const effectiveRole: UserRole = realIsAdmin
    ? previewRole
    : currentAccount?.role ?? 'student';

  const handleCreateAccount = async (input: AccountFormInput) => {
    if (!firebaseUser || !realIsAdmin) return;
    await createUniversityAccount(input, firebaseUser.uid);
    const updatedAccounts = await fetchAllAccounts();
    setAccounts(updatedAccounts);
    const nextStats = await syncCampusStats(updatedAccounts, books);
    setStats(nextStats);
    const idLabel = input.universityId.trim().toUpperCase();
    await logAuditEvent({
      actorRole: 'admin',
      category: 'account',
      action: 'create_account',
      targetId: idLabel,
      summary: `Created ${input.role} ID ${idLabel} for ${input.fullName.trim()}.`,
    });
    await refreshAuditLogs();
    showToast(`Created ID ${idLabel}.`);
  };

  const handleUpdateAccount = async (accountId: string, input: AccountFormInput) => {
    if (!realIsAdmin) return;
    await updateAccountAsAdmin(accountId, input);
    const updatedAccounts = await fetchAllAccounts();
    setAccounts(updatedAccounts);
    const mine = updatedAccounts.find((a) => a.id === currentAccount?.id);
    if (mine) setCurrentAccount(mine);
    const nextStats = await syncCampusStats(updatedAccounts, books);
    setStats(nextStats);
    const idLabel = input.universityId.trim().toUpperCase();
    await logAuditEvent({
      actorRole: 'admin',
      category: 'account',
      action: 'update_account',
      targetId: idLabel,
      summary: `Updated account ${idLabel} (${input.status}, ${input.role}).`,
    });
    await refreshAuditLogs();
    showToast(`Updated account ${idLabel}.`);
  };

  const handleUnlinkAccount = async (target: UniversityAccount) => {
    if (!realIsAdmin) return;
    await unlinkAccountUid(target.id);
    const updatedAccounts = await fetchAllAccounts();
    setAccounts(updatedAccounts);
    await logAuditEvent({
      actorRole: 'admin',
      category: 'security',
      action: 'unlink_google_login',
      targetId: target.universityId,
      summary: `Revoked linked Google login for ${target.fullName} (${target.universityId}).`,
    });
    await refreshAuditLogs();
    showToast(`Revoked linked login for ${target.universityId}.`);
  };

  const handleDeleteAccount = async (target: UniversityAccount) => {
    if (!realIsAdmin) return;
    const isSelf = target.id === currentAccount?.id;
    if (isSelf) {
      await reauthenticateCurrentUser();
    }
    await logAuditEvent({
      actorRole: 'admin',
      category: 'account',
      action: isSelf ? 'delete_own_account' : 'delete_account',
      targetId: target.universityId,
      summary: `Deleted ${target.role} account ${target.fullName} (${target.universityId}).`,
    });
    await deleteUniversityAccount(target.id);
    if (isSelf) {
      const remaining = accounts.filter((a) => a.id !== target.id);
      await syncCampusStats(remaining, books);
      await signOut(auth);
      return;
    }
    const updatedAccounts = await fetchAllAccounts();
    setAccounts(updatedAccounts);
    const nextStats = await syncCampusStats(updatedAccounts, books);
    setStats(nextStats);
    await refreshAuditLogs();
    showToast(`Deleted account ${target.universityId}.`);
  };

  const handleSaveOwnProfile = async (input: ProfileFormInput) => {
    if (!currentAccount) return;
    await updateOwnProfile(currentAccount.id, input);
    const updatedSelf: UniversityAccount = {
      ...currentAccount,
      fullName: input.fullName.trim(),
      department: input.department.trim(),
      programOrTitle: input.programOrTitle.trim(),
      officeOrYear: input.officeOrYear.trim(),
      phone: input.phone.trim(),
      bio: input.bio.trim(),
    };
    setCurrentAccount(updatedSelf);
    if (realIsAdmin) {
      setAccounts((prev) => prev.map((a) => (a.id === updatedSelf.id ? updatedSelf : a)));
    }
    await logAuditEvent({
      actorRole: realIsAdmin ? 'admin' : currentAccount.role,
      category: 'profile',
      action: 'update_own_profile',
      targetId: currentAccount.universityId,
      summary: `Updated own personal profile information (${currentAccount.universityId}).`,
    });
    if (realIsAdmin) {
      await refreshAuditLogs();
    }
    showToast('Profile information saved.');
  };

  const handleDeleteOwnAccount = async () => {
    if (!realIsAdmin || !currentAccount) return;
    await handleDeleteAccount(currentAccount);
  };

  const handleCreateBook = async (input: BookFormInput) => {
    if (!firebaseUser || !realIsAdmin) return;
    await createLibraryBook(input, firebaseUser.uid);
    const updatedBooks = await fetchBooks();
    setBooks(updatedBooks);
    const nextStats = await syncCampusStats(accounts, updatedBooks);
    setStats(nextStats);
    await logAuditEvent({
      actorRole: 'admin',
      category: 'book',
      action: 'add_book',
      targetId: input.isbn.trim(),
      summary: `Added book "${input.title.trim()}" (${input.totalCopies} copies).`,
    });
    await refreshAuditLogs();
    showToast(`Added "${input.title.trim()}" to catalog.`);
  };

  const handleUpdateBook = async (bookId: string, input: BookFormInput) => {
    if (!realIsAdmin) return;
    await updateLibraryBook(bookId, input);
    const updatedBooks = await fetchBooks();
    setBooks(updatedBooks);
    const nextStats = await syncCampusStats(accounts, updatedBooks);
    setStats(nextStats);
    await logAuditEvent({
      actorRole: 'admin',
      category: 'book',
      action: 'update_book',
      targetId: input.isbn.trim(),
      summary: `Updated book "${input.title.trim()}" (${input.availableCopies}/${input.totalCopies} available).`,
    });
    await refreshAuditLogs();
    showToast(`Updated "${input.title.trim()}".`);
  };

  const handleDeleteBook = async (book: LibraryBook) => {
    if (!realIsAdmin) return;
    await deleteLibraryBook(book.id);
    const updatedBooks = await fetchBooks();
    setBooks(updatedBooks);
    const nextStats = await syncCampusStats(accounts, updatedBooks);
    setStats(nextStats);
    await logAuditEvent({
      actorRole: 'admin',
      category: 'book',
      action: 'delete_book',
      targetId: book.isbn,
      summary: `Deleted book "${book.title}" (ISBN ${book.isbn}) from catalog.`,
    });
    await refreshAuditLogs();
    showToast(`Deleted "${book.title}".`);
  };

  const handleSeedSampleData = async () => {
    if (!firebaseUser || !realIsAdmin) return;
    setSeeding(true);
    try {
      await seedSampleUniversityRecords(firebaseUser.uid);
      const [loadedAccounts, loadedBooks] = await Promise.all([
        fetchAllAccounts(),
        fetchBooks(),
      ]);
      setAccounts(loadedAccounts);
      setBooks(loadedBooks);
      const nextStats = await syncCampusStats(loadedAccounts, loadedBooks);
      setStats(nextStats);
      await logAuditEvent({
        actorRole: 'admin',
        category: 'security',
        action: 'load_sample_data',
        targetId: 'seed-batch',
        summary: 'Loaded 5 sample accounts and 5 sample library books.',
      });
      await refreshAuditLogs();
      showToast('Loaded sample students, teachers, and books.');
    } catch (err) {
      setRuntimeError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady || loadingSession) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-slate-200 border-t-[#1E3A5F] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-600">Loading Alderbrook University Portal...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <SignInView
        onSignIn={handleSignIn}
        signingIn={signingIn}
        errorMessage={authError}
      />
    );
  }

  if (showLoginPage) {
    return (
      <SignInView
        onSignIn={handleSignIn}
        signingIn={signingIn}
        errorMessage={authError}
        signedInEmail={firebaseUser.email}
        onReturnToPortal={() => setShowLoginPage(false)}
      />
    );
  }

  if (!firebaseUser.emailVerified) {
    return (
      <InactiveAccountView
        reason="unverified"
        email={firebaseUser.email ?? 'Unknown email'}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  if (!currentAccount) {
    return (
      <UnassignedAccountView
        email={firebaseUser.email ?? 'Unknown email'}
        onRetry={() => void bootstrapSession(firebaseUser)}
        onSignOut={() => void handleSignOut()}
        busy={loadingSession}
      />
    );
  }

  if (currentAccount.status === 'inactive' && !realIsAdmin) {
    return (
      <InactiveAccountView
        reason="inactive"
        email={currentAccount.email}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  const headerAction =
    effectiveRole === 'admin' && activePage !== 'accounts' ? (
      <button
        type="button"
        onClick={() => setActivePage('accounts')}
        className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        Manage IDs
      </button>
    ) : (
      <span className="text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
        {effectiveRole === 'admin'
          ? 'Administrator'
          : effectiveRole === 'teacher'
            ? 'Teacher'
            : 'Student'}
      </span>
    );

  return (
    <AppShell
      activePage={activePage}
      onNavigate={setActivePage}
      account={currentAccount}
      realIsAdmin={realIsAdmin}
      effectiveRole={effectiveRole}
      onPreviewRoleChange={setPreviewRole}
      onShowLoginPage={() => setShowLoginPage(true)}
      onSignOut={() => void handleSignOut()}
      headerAction={headerAction}
    >
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-sm px-4 py-2.5 rounded-lg border border-slate-800 shadow-lg"
        >
          {toast}
        </div>
      )}

      <ConfirmModal
        open={idleWarningOpen}
        title="Session expiring soon"
        description="You have been inactive for 14 minutes. For your security, you will be automatically signed out in 60 seconds."
        confirmLabel="Stay Signed In"
        cancelLabel="Sign Out Now"
        onConfirm={resetIdleTimers}
        onCancel={() => void handleSignOut()}
      />

      {activePage === 'dashboard' && (
        <DashboardView
          account={currentAccount}
          effectiveRole={effectiveRole}
          realIsAdmin={realIsAdmin}
          stats={stats}
          books={books}
          accountsCount={accounts.length}
          loading={loadingData}
          seeding={seeding}
          onNavigate={setActivePage}
          onSeedSampleData={handleSeedSampleData}
        />
      )}

      {activePage === 'accounts' && effectiveRole === 'admin' && realIsAdmin && (
        <AccountsView
          accounts={accounts}
          currentAccountId={currentAccount.id}
          loading={loadingData}
          onCreateAccount={handleCreateAccount}
          onUpdateAccount={handleUpdateAccount}
          onDeleteAccount={handleDeleteAccount}
          onUnlinkAccount={handleUnlinkAccount}
        />
      )}

      {activePage === 'books' && (
        <BooksView
          books={books}
          effectiveRole={effectiveRole}
          loading={loadingData}
          onCreateBook={handleCreateBook}
          onUpdateBook={handleUpdateBook}
          onDeleteBook={handleDeleteBook}
        />
      )}

      {activePage === 'profile' && (
        <ProfileView
          account={currentAccount}
          effectiveRole={effectiveRole}
          realIsAdmin={realIsAdmin}
          onSaveProfile={handleSaveOwnProfile}
          onDeleteOwnAccount={handleDeleteOwnAccount}
        />
      )}

      {activePage === 'security' && effectiveRole === 'admin' && realIsAdmin && (
        <SecurityView
          logs={auditLogs}
          loading={loadingAudit}
          adminEmail={firebaseUser.email ?? currentAccount.email}
          onRefresh={refreshAuditLogs}
        />
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalApp />
    </ErrorBoundary>
  );
}
