import { reauthenticateWithPopup, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  AccountFormInput,
  AuditCategory,
  AuditLogEntry,
  BookFormInput,
  CampusStats,
  LibraryBook,
  ProfileFormInput,
  UniversityAccount,
  UserRole,
} from '../types';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { LIMITS, sanitizeDocId, sanitizeText } from './validation';

const ACCOUNTS_COL = 'accounts';
const ADMINS_COL = 'admins';
const BOOKS_COL = 'books';
const AUDIT_COL = 'auditLogs';
const STATS_DOC_PATH = 'stats/overview';

function mapAccount(id: string, data: Record<string, unknown>): UniversityAccount {
  return {
    id,
    universityId: String(data.universityId ?? ''),
    role: (data.role as UniversityAccount['role']) ?? 'student',
    fullName: String(data.fullName ?? ''),
    email: String(data.email ?? ''),
    department: String(data.department ?? ''),
    programOrTitle: String(data.programOrTitle ?? ''),
    officeOrYear: String(data.officeOrYear ?? ''),
    phone: String(data.phone ?? ''),
    bio: String(data.bio ?? ''),
    status: (data.status as UniversityAccount['status']) ?? 'active',
    linkedUid: String(data.linkedUid ?? ''),
    createdBy: String(data.createdBy ?? ''),
    createdAt: (data.createdAt as UniversityAccount['createdAt']) ?? null,
    updatedAt: (data.updatedAt as UniversityAccount['updatedAt']) ?? null,
  };
}

function mapBook(id: string, data: Record<string, unknown>): LibraryBook {
  return {
    id,
    isbn: String(data.isbn ?? ''),
    title: String(data.title ?? ''),
    author: String(data.author ?? ''),
    category: String(data.category ?? ''),
    publisher: String(data.publisher ?? ''),
    publishedYear: Number(data.publishedYear ?? 2024),
    shelfLocation: String(data.shelfLocation ?? ''),
    totalCopies: Number(data.totalCopies ?? 1),
    availableCopies: Number(data.availableCopies ?? 0),
    description: String(data.description ?? ''),
    isCatalogItem: true,
    createdBy: String(data.createdBy ?? ''),
    createdAt: (data.createdAt as LibraryBook['createdAt']) ?? null,
    updatedAt: (data.updatedAt as LibraryBook['updatedAt']) ?? null,
  };
}

function mapAuditLog(id: string, data: Record<string, unknown>): AuditLogEntry {
  return {
    id,
    actorUid: String(data.actorUid ?? ''),
    actorEmail: String(data.actorEmail ?? ''),
    actorRole: (data.actorRole as UserRole) ?? 'student',
    category: (data.category as AuditCategory) ?? 'security',
    action: String(data.action ?? ''),
    targetId: String(data.targetId ?? ''),
    summary: String(data.summary ?? ''),
    createdAt: (data.createdAt as AuditLogEntry['createdAt']) ?? null,
  };
}

export async function reauthenticateCurrentUser(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  await reauthenticateWithPopup(user, googleProvider);
  return true;
}

export async function logAuditEvent(params: {
  actorRole: UserRole;
  category: AuditCategory;
  action: string;
  targetId: string;
  summary: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) return;

  const logId = sanitizeDocId(`log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
  const cleanAction = params.action
    .toLowerCase()
    .replace(/[^a-z0-9_\-]/g, '_')
    .slice(0, LIMITS.AUDIT_ACTION_MAX);

  const payload = {
    actorUid: user.uid,
    actorEmail: user.email.toLowerCase().slice(0, LIMITS.EMAIL_MAX),
    actorRole: params.actorRole,
    category: params.category,
    action: cleanAction.length >= 2 ? cleanAction : 'event',
    targetId: sanitizeText(params.targetId, 128),
    summary: sanitizeText(params.summary, LIMITS.AUDIT_SUMMARY_MAX),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, AUDIT_COL, logId), payload);
  } catch (error) {
    console.warn('Audit log write skipped:', error instanceof Error ? error.message : String(error));
  }
}

export async function fetchAuditLogs(): Promise<AuditLogEntry[]> {
  try {
    const q = query(
      collection(db, AUDIT_COL),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapAuditLog(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, AUDIT_COL);
  }
}

/**
 * Resolves the signed-in user's institutional account and admin privilege status.
 * Automatically bootstraps the designated admin email on first sign-in.
 */
export async function resolveUserSession(user: User): Promise<{
  isAdminUser: boolean;
  account: UniversityAccount | null;
}> {
  if (!user.emailVerified) {
    return { isAdminUser: false, account: null };
  }

  const email = (user.email ?? '').toLowerCase();
  const isBootstrapped = Boolean(user.emailVerified && email === BOOTSTRAPPED_ADMIN_EMAIL);

  let isAdminUser = isBootstrapped;

  if (!isAdminUser) {
    try {
      const adminSnap = await getDoc(doc(db, ADMINS_COL, user.uid));
      isAdminUser = adminSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `${ADMINS_COL}/${user.uid}`);
    }
  } else {
    try {
      const adminRef = doc(db, ADMINS_COL, user.uid);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          userId: user.uid,
          email,
          grantedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${ADMINS_COL}/${user.uid}`);
    }
  }

  // Look up existing account linked to this UID
  let foundAccount: UniversityAccount | null = null;
  try {
    const uidQuery = query(
      collection(db, ACCOUNTS_COL),
      where('linkedUid', '==', user.uid),
      limit(1)
    );
    const uidSnap = await getDocs(uidQuery);
    if (!uidSnap.empty) {
      const docSnap = uidSnap.docs[0];
      foundAccount = mapAccount(docSnap.id, docSnap.data());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ACCOUNTS_COL);
  }

  // If not yet linked by UID, look up by verified email (e.g., pre-created by Admin)
  if (!foundAccount && email) {
    try {
      const emailQuery = query(
        collection(db, ACCOUNTS_COL),
        where('email', '==', email),
        limit(1)
      );
      const emailSnap = await getDocs(emailQuery);
      if (!emailSnap.empty) {
        const docSnap = emailSnap.docs[0];
        const candidate = mapAccount(docSnap.id, docSnap.data());
        // Only auto-link active accounts; inactive accounts remain blocked
        if (!candidate.linkedUid && candidate.status === 'active') {
          await updateDoc(doc(db, ACCOUNTS_COL, docSnap.id), {
            linkedUid: user.uid,
            updatedAt: serverTimestamp(),
          });
          candidate.linkedUid = user.uid;
        }
        foundAccount = candidate;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, ACCOUNTS_COL);
    }
  }

  // If bootstrapped admin has no account document yet, create their ADM record
  if (!foundAccount && isBootstrapped) {
    const adminDocId = sanitizeDocId(`ADM-${user.uid.slice(0, 20)}`);
    const displayName = sanitizeText(
      user.displayName ?? 'University Administrator',
      LIMITS.FULL_NAME_MAX
    );
    const payload = {
      universityId: `ADM-${new Date().getFullYear()}-001`,
      role: 'admin' as const,
      fullName: displayName.length >= 2 ? displayName : 'University Administrator',
      email,
      department: 'Administration',
      programOrTitle: 'University Registrar & Admin',
      officeOrYear: 'Administration Hall, Suite 100',
      phone: '',
      bio: 'Primary institutional administrator managing student/faculty IDs and library catalog records.',
      status: 'active' as const,
      linkedUid: user.uid,
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, ACCOUNTS_COL, adminDocId), payload);
      const freshSnap = await getDoc(doc(db, ACCOUNTS_COL, adminDocId));
      if (freshSnap.exists()) {
        foundAccount = mapAccount(freshSnap.id, freshSnap.data());
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `${ACCOUNTS_COL}/${adminDocId}`);
    }
  }

  return { isAdminUser, account: foundAccount };
}

export async function fetchAllAccounts(): Promise<UniversityAccount[]> {
  try {
    const q = query(collection(db, ACCOUNTS_COL), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapAccount(d.id, d.data()))
      .sort((a, b) => a.universityId.localeCompare(b.universityId));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ACCOUNTS_COL);
  }
}

export async function fetchBooks(): Promise<LibraryBook[]> {
  try {
    const q = query(
      collection(db, BOOKS_COL),
      where('isCatalogItem', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapBook(d.id, d.data()))
      .sort((a, b) => a.title.localeCompare(b.title));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, BOOKS_COL);
  }
}

export async function fetchCampusStats(): Promise<CampusStats | null> {
  try {
    const snap = await getDoc(doc(db, 'stats', 'overview'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      totalStudents: Number(data.totalStudents ?? 0),
      totalTeachers: Number(data.totalTeachers ?? 0),
      totalBooks: Number(data.totalBooks ?? 0),
      totalCopies: Number(data.totalCopies ?? 0),
      availableCopies: Number(data.availableCopies ?? 0),
      updatedAt: (data.updatedAt as CampusStats['updatedAt']) ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, STATS_DOC_PATH);
  }
}

export async function syncCampusStats(
  accounts: UniversityAccount[],
  books: LibraryBook[]
): Promise<CampusStats> {
  const totalStudents = accounts.filter((a) => a.role === 'student').length;
  const totalTeachers = accounts.filter((a) => a.role === 'teacher').length;
  const totalBooks = books.length;
  const totalCopies = books.reduce((sum, b) => sum + b.totalCopies, 0);
  const availableCopies = books.reduce((sum, b) => sum + b.availableCopies, 0);

  const payload = {
    totalStudents,
    totalTeachers,
    totalBooks,
    totalCopies,
    availableCopies,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'stats', 'overview'), payload);
    return {
      totalStudents,
      totalTeachers,
      totalBooks,
      totalCopies,
      availableCopies,
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, STATS_DOC_PATH);
  }
}

export async function createUniversityAccount(
  input: AccountFormInput,
  adminUid: string
): Promise<UniversityAccount> {
  const normalizedId = sanitizeText(input.universityId.toUpperCase(), LIMITS.UNIVERSITY_ID_MAX);
  const docId = sanitizeDocId(`${normalizedId}-${Date.now().toString(36)}`);
  const payload = {
    universityId: normalizedId,
    role: input.role,
    fullName: sanitizeText(input.fullName, LIMITS.FULL_NAME_MAX),
    email: sanitizeText(input.email.toLowerCase(), LIMITS.EMAIL_MAX),
    department: sanitizeText(input.department, LIMITS.DEPARTMENT_MAX),
    programOrTitle: sanitizeText(input.programOrTitle, LIMITS.PROGRAM_OR_TITLE_MAX),
    officeOrYear: sanitizeText(input.officeOrYear, LIMITS.OFFICE_OR_YEAR_MAX),
    phone: sanitizeText(input.phone, LIMITS.PHONE_MAX),
    bio: sanitizeText(input.bio, LIMITS.BIO_MAX, true),
    status: input.status,
    linkedUid: '',
    createdBy: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, ACCOUNTS_COL, docId), payload);
    const snap = await getDoc(doc(db, ACCOUNTS_COL, docId));
    return mapAccount(docId, snap.exists() ? snap.data() : payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${ACCOUNTS_COL}/${docId}`);
  }
}

export async function updateAccountAsAdmin(
  accountId: string,
  input: AccountFormInput
): Promise<void> {
  const payload = {
    universityId: sanitizeText(input.universityId.toUpperCase(), LIMITS.UNIVERSITY_ID_MAX),
    role: input.role,
    fullName: sanitizeText(input.fullName, LIMITS.FULL_NAME_MAX),
    email: sanitizeText(input.email.toLowerCase(), LIMITS.EMAIL_MAX),
    department: sanitizeText(input.department, LIMITS.DEPARTMENT_MAX),
    programOrTitle: sanitizeText(input.programOrTitle, LIMITS.PROGRAM_OR_TITLE_MAX),
    officeOrYear: sanitizeText(input.officeOrYear, LIMITS.OFFICE_OR_YEAR_MAX),
    phone: sanitizeText(input.phone, LIMITS.PHONE_MAX),
    bio: sanitizeText(input.bio, LIMITS.BIO_MAX, true),
    status: input.status,
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, ACCOUNTS_COL, accountId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ACCOUNTS_COL}/${accountId}`);
  }
}

export async function unlinkAccountUid(accountId: string): Promise<void> {
  try {
    await updateDoc(doc(db, ACCOUNTS_COL, accountId), {
      linkedUid: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ACCOUNTS_COL}/${accountId}`);
  }
}

export async function updateOwnProfile(
  accountId: string,
  input: ProfileFormInput
): Promise<void> {
  const payload = {
    fullName: sanitizeText(input.fullName, LIMITS.FULL_NAME_MAX),
    department: sanitizeText(input.department, LIMITS.DEPARTMENT_MAX),
    programOrTitle: sanitizeText(input.programOrTitle, LIMITS.PROGRAM_OR_TITLE_MAX),
    officeOrYear: sanitizeText(input.officeOrYear, LIMITS.OFFICE_OR_YEAR_MAX),
    phone: sanitizeText(input.phone, LIMITS.PHONE_MAX),
    bio: sanitizeText(input.bio, LIMITS.BIO_MAX, true),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, ACCOUNTS_COL, accountId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ACCOUNTS_COL}/${accountId}`);
  }
}

export async function deleteUniversityAccount(accountId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, ACCOUNTS_COL, accountId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ACCOUNTS_COL}/${accountId}`);
  }
}

export async function createLibraryBook(
  input: BookFormInput,
  adminUid: string
): Promise<LibraryBook> {
  const cleanIsbn = sanitizeText(input.isbn, LIMITS.ISBN_MAX);
  const docId = sanitizeDocId(`book-${cleanIsbn}-${Date.now().toString(36)}`);
  const payload = {
    isbn: cleanIsbn,
    title: sanitizeText(input.title, LIMITS.BOOK_TITLE_MAX),
    author: sanitizeText(input.author, LIMITS.BOOK_AUTHOR_MAX),
    category: sanitizeText(input.category, LIMITS.BOOK_CATEGORY_MAX),
    publisher: sanitizeText(input.publisher, LIMITS.BOOK_PUBLISHER_MAX),
    publishedYear: Math.trunc(input.publishedYear),
    shelfLocation: sanitizeText(input.shelfLocation, LIMITS.BOOK_SHELF_MAX),
    totalCopies: Math.trunc(input.totalCopies),
    availableCopies: Math.trunc(input.availableCopies),
    description: sanitizeText(input.description, LIMITS.BOOK_DESC_MAX, true),
    isCatalogItem: true as const,
    createdBy: adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, BOOKS_COL, docId), payload);
    const snap = await getDoc(doc(db, BOOKS_COL, docId));
    return mapBook(docId, snap.exists() ? snap.data() : payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${BOOKS_COL}/${docId}`);
  }
}

export async function updateLibraryBook(
  bookId: string,
  input: BookFormInput
): Promise<void> {
  const payload = {
    isbn: sanitizeText(input.isbn, LIMITS.ISBN_MAX),
    title: sanitizeText(input.title, LIMITS.BOOK_TITLE_MAX),
    author: sanitizeText(input.author, LIMITS.BOOK_AUTHOR_MAX),
    category: sanitizeText(input.category, LIMITS.BOOK_CATEGORY_MAX),
    publisher: sanitizeText(input.publisher, LIMITS.BOOK_PUBLISHER_MAX),
    publishedYear: Math.trunc(input.publishedYear),
    shelfLocation: sanitizeText(input.shelfLocation, LIMITS.BOOK_SHELF_MAX),
    totalCopies: Math.trunc(input.totalCopies),
    availableCopies: Math.trunc(input.availableCopies),
    description: sanitizeText(input.description, LIMITS.BOOK_DESC_MAX, true),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, BOOKS_COL, bookId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${BOOKS_COL}/${bookId}`);
  }
}

export async function deleteLibraryBook(bookId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, BOOKS_COL, bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${BOOKS_COL}/${bookId}`);
  }
}

/**
 * One-time explicit user-triggered seed (<= 10 docs total: 5 accounts + 5 books).
 * Never called automatically on mount or empty snapshot.
 */
export async function seedSampleUniversityRecords(adminUid: string): Promise<void> {
  const year = new Date().getFullYear();
  const batch = writeBatch(db);

  const sampleAccounts = [
    {
      id: `seed-stu-${year}-001`,
      universityId: `STU-${year}-001`,
      role: 'student',
      fullName: 'Maya Lin',
      email: 'maya.lin@alderbrook.edu',
      department: 'Computer Science',
      programOrTitle: 'B.Sc. Computer Science',
      officeOrYear: 'Year 3',
      phone: '+1 555-0142',
      bio: 'Focusing on distributed systems and database internals.',
      status: 'active',
    },
    {
      id: `seed-stu-${year}-002`,
      universityId: `STU-${year}-002`,
      role: 'student',
      fullName: 'Daniel Okafor',
      email: 'daniel.okafor@alderbrook.edu',
      department: 'Mathematics',
      programOrTitle: 'B.Sc. Applied Mathematics',
      officeOrYear: 'Year 2',
      phone: '+1 555-0188',
      bio: 'Researching stochastic modeling and numerical optimization.',
      status: 'active',
    },
    {
      id: `seed-stu-${year}-003`,
      universityId: `STU-${year}-003`,
      role: 'student',
      fullName: 'Sofia Alvarez',
      email: 'sofia.alvarez@alderbrook.edu',
      department: 'Economics',
      programOrTitle: 'B.A. Economics',
      officeOrYear: 'Year 4',
      phone: '+1 555-0194',
      bio: 'Senior thesis on regional transit investment outcomes.',
      status: 'active',
    },
    {
      id: `seed-tch-${year}-001`,
      universityId: `TCH-${year}-001`,
      role: 'teacher',
      fullName: 'Dr. Henrik Lindholm',
      email: 'h.lindholm@alderbrook.edu',
      department: 'Physics',
      programOrTitle: 'Associate Professor',
      officeOrYear: 'Science Hall, Room 412',
      phone: '+1 555-0117',
      bio: 'Teaching classical mechanics, quantum optics, and lab instrumentation.',
      status: 'active',
    },
    {
      id: `seed-tch-${year}-002`,
      universityId: `TCH-${year}-002`,
      role: 'teacher',
      fullName: 'Prof. Nadia Rahman',
      email: 'n.rahman@alderbrook.edu',
      department: 'Computer Science',
      programOrTitle: 'Senior Lecturer',
      officeOrYear: 'Engineering Wing, Room 208',
      phone: '+1 555-0126',
      bio: 'Faculty advisor for undergraduate algorithms and software architecture.',
      status: 'active',
    },
  ];

  const sampleBooks = [
    {
      id: 'seed-book-clrs',
      isbn: '978-0-262-04630-5',
      title: 'Introduction to Algorithms',
      author: 'Thomas H. Cormen, Charles E. Leiserson',
      category: 'Computer Science',
      publisher: 'MIT Press',
      publishedYear: 2022,
      shelfLocation: 'CS-101-A',
      totalCopies: 12,
      availableCopies: 8,
      description: 'Comprehensive fourth-edition reference covering data structures, graph algorithms, and complexity analysis.',
    },
    {
      id: 'seed-book-strang',
      isbn: '978-1-7331466-7-8',
      title: 'Introduction to Linear Algebra',
      author: 'Gilbert Strang',
      category: 'Mathematics',
      publisher: 'Wellesley-Cambridge Press',
      publishedYear: 2023,
      shelfLocation: 'MA-204-B',
      totalCopies: 9,
      availableCopies: 6,
      description: 'Foundational text on vector spaces, matrix factorizations, eigenvalues, and applied computation.',
    },
    {
      id: 'seed-book-ddia',
      isbn: '978-1-449-37332-0',
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      category: 'Computer Science',
      publisher: "O'Reilly Media",
      publishedYear: 2017,
      shelfLocation: 'CS-312-C',
      totalCopies: 7,
      availableCopies: 3,
      description: 'Architectural principles behind reliable, scalable, and maintainable storage and streaming systems.',
    },
    {
      id: 'seed-book-griffiths',
      isbn: '978-1-108-42041-9',
      title: 'Introduction to Electrodynamics',
      author: 'David J. Griffiths',
      category: 'Physics',
      publisher: 'Cambridge University Press',
      publishedYear: 2017,
      shelfLocation: 'PH-118-A',
      totalCopies: 6,
      availableCopies: 1,
      description: 'Clear undergraduate presentation of vector analysis, electrostatics, magnetostatics, and Maxwell equations.',
    },
    {
      id: 'seed-book-mankiw',
      isbn: '978-0-357-72271-8',
      title: 'Principles of Economics',
      author: 'N. Gregory Mankiw',
      category: 'Economics',
      publisher: 'Cengage Learning',
      publishedYear: 2023,
      shelfLocation: 'EC-105-D',
      totalCopies: 10,
      availableCopies: 10,
      description: 'Core introductory survey spanning microeconomic market theory, public policy, and macroeconomics.',
    },
  ];

  for (const acc of sampleAccounts) {
    batch.set(doc(db, ACCOUNTS_COL, acc.id), {
      universityId: acc.universityId,
      role: acc.role,
      fullName: acc.fullName,
      email: acc.email,
      department: acc.department,
      programOrTitle: acc.programOrTitle,
      officeOrYear: acc.officeOrYear,
      phone: acc.phone,
      bio: acc.bio,
      status: acc.status,
      linkedUid: '',
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const book of sampleBooks) {
    batch.set(doc(db, BOOKS_COL, book.id), {
      isbn: book.isbn,
      title: book.title,
      author: book.author,
      category: book.category,
      publisher: book.publisher,
      publishedYear: book.publishedYear,
      shelfLocation: book.shelfLocation,
      totalCopies: book.totalCopies,
      availableCopies: book.availableCopies,
      description: book.description,
      isCatalogItem: true,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}
