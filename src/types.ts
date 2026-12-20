import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'student' | 'teacher';
export type AccountStatus = 'active' | 'inactive';
export type ActivePage = 'dashboard' | 'accounts' | 'books' | 'profile' | 'security';
export type AuditCategory = 'account' | 'book' | 'profile' | 'security';

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: UserRole;
  category: AuditCategory;
  action: string;
  targetId: string;
  summary: string;
  createdAt: Timestamp | null;
}

export interface UniversityAccount {
  id: string;
  universityId: string;
  role: UserRole;
  fullName: string;
  email: string;
  department: string;
  programOrTitle: string;
  officeOrYear: string;
  phone: string;
  bio: string;
  status: AccountStatus;
  linkedUid: string;
  createdBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface LibraryBook {
  id: string;
  isbn: string;
  title: string;
  author: string;
  category: string;
  publisher: string;
  publishedYear: number;
  shelfLocation: string;
  totalCopies: number;
  availableCopies: number;
  description: string;
  isCatalogItem: true;
  createdBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CampusStats {
  totalStudents: number;
  totalTeachers: number;
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  updatedAt: Timestamp | null;
}

export interface AccountFormInput {
  universityId: string;
  role: UserRole;
  fullName: string;
  email: string;
  department: string;
  programOrTitle: string;
  officeOrYear: string;
  phone: string;
  bio: string;
  status: AccountStatus;
}

export interface ProfileFormInput {
  fullName: string;
  department: string;
  programOrTitle: string;
  officeOrYear: string;
  phone: string;
  bio: string;
}

export interface BookFormInput {
  isbn: string;
  title: string;
  author: string;
  category: string;
  publisher: string;
  publishedYear: number;
  shelfLocation: string;
  totalCopies: number;
  availableCopies: number;
  description: string;
}
