import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import type {
  AccountFormInput,
  ActivePage,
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
  fetchBooks,
  fetchCampusStats,
  resolveUserSession,
  seedSampleUniversityRecords,
  syncCampusStats,
  updateAccountAsAdmin,
  updateLibraryBook,
  updateOwnProfile,
} from './lib/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SignInView } from './components/SignInView';
import { UnassignedAccountView } from './components/UnassignedAccountView';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { AccountsView } from './components/AccountsView';
import { BooksView } from './components/BooksView';
import { ProfileView } from './components/ProfileView';

const EMPTY_STATS: CampusStats = {
  totalStudents: 0,
  totalTeachers: 0,
  totalBooks: 0,
  totalCopies: 0,
  availableCopies: 0,
  updatedAt: null,
};

function PortalApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [realIsAdmin, setRealIsAdmin] = useState(false);
  const [previewRole, setPreviewRole] = useState<UserRole>('admin');
  const [currentAccount, setCurrentAccount] = useState<UniversityAccount | null>(null);
  const [accounts, setAccounts] = useState<UniversityAccount[]>([]);
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [stats, setStats] = useState<CampusStats>(EMPTY_STATS);
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [loadingSession, setLoadingSession] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [runtimeError, setRuntimeError] = useState<Error | null>(null);

  if (runtimeError) {
    throw runtimeError;
  }

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3500);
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
        const loadedAccounts = await fetchAllAccounts();
        setAccounts(loadedAccounts);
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
        if (session.account) {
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
        setStats(EMPTY_STATS);
        setActivePage('dashboard');
        setPreviewRole('admin');
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [bootstrapSession]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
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
    showToast(`Created ID ${input.universityId.trim().toUpperCase()}.`);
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
    showToast(`Updated account ${input.universityId.trim().toUpperCase()}.`);
  };

  const handleDeleteAccount = async (target: UniversityAccount) => {
    if (!realIsAdmin) return;
    await deleteUniversityAccount(target.id);
    if (target.id === currentAccount?.id) {
      const remaining = accounts.filter((a) => a.id !== target.id);
      await syncCampusStats(remaining, books);
      await signOut(auth);
      return;
    }
    const updatedAccounts = await fetchAllAccounts();
    setAccounts(updatedAccounts);
    const nextStats = await syncCampusStats(updatedAccounts, books);
    setStats(nextStats);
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
    showToast(`Added "${input.title.trim()}" to catalog.`);
  };

  const handleUpdateBook = async (bookId: string, input: BookFormInput) => {
    if (!realIsAdmin) return;
    await updateLibraryBook(bookId, input);
    const updatedBooks = await fetchBooks();
    setBooks(updatedBooks);
    const nextStats = await syncCampusStats(accounts, updatedBooks);
    setStats(nextStats);
    showToast(`Updated "${input.title.trim()}".`);
  };

  const handleDeleteBook = async (book: LibraryBook) => {
    if (!realIsAdmin) return;
    await deleteLibraryBook(book.id);
    const updatedBooks = await fetchBooks();
    setBooks(updatedBooks);
    const nextStats = await syncCampusStats(accounts, updatedBooks);
    setStats(nextStats);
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
