import type { AccountFormInput, BookFormInput, ProfileFormInput, UserRole } from '../types';

// Constants & regex patterns synchronized verbatim with firebase-blueprint.json and firestore.rules
export const REGEX = {
  ID: /^[a-zA-Z0-9_\-]+$/,
  UNIVERSITY_ID: /^[A-Z]{3}-[0-9]{4}-[0-9]{3,5}$/,
  EMAIL: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  PHONE: /^[0-9+\-\s\(\)]+$/,
  ISBN: /^[0-9Xx\-]+$/,
  AUDIT_ACTION: /^[a-z0-9_\-]+$/,
};

export function sanitizeText(value: string, maxLength: number, allowNewlines = false): string {
  const pattern = allowNewlines ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g;
  return value.replace(pattern, '').trim().slice(0, maxLength);
}

export const LIMITS = {
  UNIVERSITY_ID_MIN: 12,
  UNIVERSITY_ID_MAX: 14,
  FULL_NAME_MIN: 2,
  FULL_NAME_MAX: 100,
  EMAIL_MIN: 5,
  EMAIL_MAX: 150,
  DEPARTMENT_MIN: 2,
  DEPARTMENT_MAX: 80,
  PROGRAM_OR_TITLE_MAX: 100,
  OFFICE_OR_YEAR_MAX: 60,
  PHONE_MAX: 30,
  BIO_MAX: 400,
  ISBN_MIN: 3,
  ISBN_MAX: 32,
  BOOK_TITLE_MIN: 1,
  BOOK_TITLE_MAX: 160,
  BOOK_AUTHOR_MIN: 1,
  BOOK_AUTHOR_MAX: 120,
  BOOK_CATEGORY_MIN: 2,
  BOOK_CATEGORY_MAX: 60,
  BOOK_PUBLISHER_MAX: 100,
  BOOK_YEAR_MIN: 1450,
  BOOK_YEAR_MAX: 2030,
  BOOK_SHELF_MIN: 1,
  BOOK_SHELF_MAX: 40,
  BOOK_COPIES_MIN: 1,
  BOOK_COPIES_MAX: 500,
  BOOK_DESC_MAX: 600,
  AUDIT_SUMMARY_MAX: 240,
  AUDIT_ACTION_MAX: 64,
};

export const DEPARTMENTS = [
  'Computer Science',
  'Mathematics',
  'Physics',
  'Electrical Engineering',
  'Economics',
  'Literature',
  'History',
  'Administration',
];

export const BOOK_CATEGORIES = [
  'Computer Science',
  'Mathematics',
  'Physics',
  'Engineering',
  'Economics',
  'Literature',
  'History',
  'Reference',
];

export function generateNextUniversityId(role: UserRole, existingIds: string[]): string {
  const prefix = role === 'student' ? 'STU' : role === 'teacher' ? 'TCH' : 'ADM';
  const year = new Date().getFullYear();
  const matcher = new RegExp(`^${prefix}-${year}-(\\d+)$`);
  let maxNum = 0;
  for (const id of existingIds) {
    const match = id.match(matcher);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `${prefix}-${year}-${String(maxNum + 1).padStart(3, '0')}`;
}

export function sanitizeDocId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  return cleaned || `doc-${Date.now()}`;
}

export function validateAccountInput(input: AccountFormInput): string | null {
  const uid = input.universityId.trim().toUpperCase();
  if (
    uid.length < LIMITS.UNIVERSITY_ID_MIN ||
    uid.length > LIMITS.UNIVERSITY_ID_MAX ||
    !REGEX.UNIVERSITY_ID.test(uid)
  ) {
    return 'University ID must match format STU-2026-001 or TCH-2026-001.';
  }
  if (!['admin', 'student', 'teacher'].includes(input.role)) {
    return 'Please select a valid institutional role.';
  }
  const fullName = input.fullName.trim();
  if (fullName.length < LIMITS.FULL_NAME_MIN || fullName.length > LIMITS.FULL_NAME_MAX) {
    return `Full name must be between ${LIMITS.FULL_NAME_MIN} and ${LIMITS.FULL_NAME_MAX} characters.`;
  }
  const email = input.email.trim().toLowerCase();
  if (email.length < LIMITS.EMAIL_MIN || email.length > LIMITS.EMAIL_MAX || !REGEX.EMAIL.test(email)) {
    return 'Please enter a valid email address.';
  }
  const dept = input.department.trim();
  if (dept.length < LIMITS.DEPARTMENT_MIN || dept.length > LIMITS.DEPARTMENT_MAX) {
    return `Department must be between ${LIMITS.DEPARTMENT_MIN} and ${LIMITS.DEPARTMENT_MAX} characters.`;
  }
  if (input.programOrTitle.trim().length > LIMITS.PROGRAM_OR_TITLE_MAX) {
    return `Program or title must be ${LIMITS.PROGRAM_OR_TITLE_MAX} characters or fewer.`;
  }
  if (input.officeOrYear.trim().length > LIMITS.OFFICE_OR_YEAR_MAX) {
    return `Year or office must be ${LIMITS.OFFICE_OR_YEAR_MAX} characters or fewer.`;
  }
  const phone = input.phone.trim();
  if (phone.length > LIMITS.PHONE_MAX) {
    return `Phone number must be ${LIMITS.PHONE_MAX} characters or fewer.`;
  }
  if (phone.length > 0 && !REGEX.PHONE.test(phone)) {
    return 'Phone number may only contain digits, spaces, +, -, and parentheses.';
  }
  if (input.bio.trim().length > LIMITS.BIO_MAX) {
    return `Bio must be ${LIMITS.BIO_MAX} characters or fewer.`;
  }
  return null;
}

export function validateProfileEditInput(input: ProfileFormInput): string | null {
  const fullName = input.fullName.trim();
  if (fullName.length < LIMITS.FULL_NAME_MIN || fullName.length > LIMITS.FULL_NAME_MAX) {
    return `Full name must be between ${LIMITS.FULL_NAME_MIN} and ${LIMITS.FULL_NAME_MAX} characters.`;
  }
  const dept = input.department.trim();
  if (dept.length < LIMITS.DEPARTMENT_MIN || dept.length > LIMITS.DEPARTMENT_MAX) {
    return `Department must be between ${LIMITS.DEPARTMENT_MIN} and ${LIMITS.DEPARTMENT_MAX} characters.`;
  }
  if (input.programOrTitle.trim().length > LIMITS.PROGRAM_OR_TITLE_MAX) {
    return `Program or title must be ${LIMITS.PROGRAM_OR_TITLE_MAX} characters or fewer.`;
  }
  if (input.officeOrYear.trim().length > LIMITS.OFFICE_OR_YEAR_MAX) {
    return `Year or office must be ${LIMITS.OFFICE_OR_YEAR_MAX} characters or fewer.`;
  }
  const phone = input.phone.trim();
  if (phone.length > LIMITS.PHONE_MAX) {
    return `Phone number must be ${LIMITS.PHONE_MAX} characters or fewer.`;
  }
  if (phone.length > 0 && !REGEX.PHONE.test(phone)) {
    return 'Phone number may only contain digits, spaces, +, -, and parentheses.';
  }
  if (input.bio.trim().length > LIMITS.BIO_MAX) {
    return `Bio must be ${LIMITS.BIO_MAX} characters or fewer.`;
  }
  return null;
}

export function validateBookInput(input: BookFormInput): string | null {
  const isbn = input.isbn.trim();
  if (isbn.length < LIMITS.ISBN_MIN || isbn.length > LIMITS.ISBN_MAX || !REGEX.ISBN.test(isbn)) {
    return 'ISBN may only contain digits, hyphens, and X (3–32 characters).';
  }
  const title = input.title.trim();
  if (title.length < LIMITS.BOOK_TITLE_MIN || title.length > LIMITS.BOOK_TITLE_MAX) {
    return `Book title must be between ${LIMITS.BOOK_TITLE_MIN} and ${LIMITS.BOOK_TITLE_MAX} characters.`;
  }
  const author = input.author.trim();
  if (author.length < LIMITS.BOOK_AUTHOR_MIN || author.length > LIMITS.BOOK_AUTHOR_MAX) {
    return `Author must be between ${LIMITS.BOOK_AUTHOR_MIN} and ${LIMITS.BOOK_AUTHOR_MAX} characters.`;
  }
  const category = input.category.trim();
  if (category.length < LIMITS.BOOK_CATEGORY_MIN || category.length > LIMITS.BOOK_CATEGORY_MAX) {
    return `Category must be between ${LIMITS.BOOK_CATEGORY_MIN} and ${LIMITS.BOOK_CATEGORY_MAX} characters.`;
  }
  if (input.publisher.trim().length > LIMITS.BOOK_PUBLISHER_MAX) {
    return `Publisher must be ${LIMITS.BOOK_PUBLISHER_MAX} characters or fewer.`;
  }
  if (
    !Number.isInteger(input.publishedYear) ||
    input.publishedYear < LIMITS.BOOK_YEAR_MIN ||
    input.publishedYear > LIMITS.BOOK_YEAR_MAX
  ) {
    return `Published year must be between ${LIMITS.BOOK_YEAR_MIN} and ${LIMITS.BOOK_YEAR_MAX}.`;
  }
  const shelf = input.shelfLocation.trim();
  if (shelf.length < LIMITS.BOOK_SHELF_MIN || shelf.length > LIMITS.BOOK_SHELF_MAX) {
    return `Shelf location must be between ${LIMITS.BOOK_SHELF_MIN} and ${LIMITS.BOOK_SHELF_MAX} characters.`;
  }
  if (
    !Number.isInteger(input.totalCopies) ||
    input.totalCopies < LIMITS.BOOK_COPIES_MIN ||
    input.totalCopies > LIMITS.BOOK_COPIES_MAX
  ) {
    return `Total copies must be an integer between ${LIMITS.BOOK_COPIES_MIN} and ${LIMITS.BOOK_COPIES_MAX}.`;
  }
  if (
    !Number.isInteger(input.availableCopies) ||
    input.availableCopies < 0 ||
    input.availableCopies > input.totalCopies
  ) {
    return 'Available copies must be between 0 and total copies.';
  }
  if (input.description.trim().length > LIMITS.BOOK_DESC_MAX) {
    return `Description must be ${LIMITS.BOOK_DESC_MAX} characters or fewer.`;
  }
  return null;
}

export function formatRoleLabel(role: UserRole): string {
  if (role === 'admin') return 'Administrator';
  if (role === 'teacher') return 'Teacher';
  return 'Student';
}
