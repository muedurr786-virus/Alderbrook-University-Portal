# Alderbrook University Portal

![Alderbrook University Library Atrium](./src/assets/images/campus_library_hero_1797802977753.jpg)

A role-based University Management System built with React, TypeScript, Tailwind CSS, Firebase Authentication, and Cloud Firestore.

## Role Permissions Matrix

| Feature | Admin | Student | Teacher |
|---|:---:|:---:|:---:|
| Create student & teacher IDs | Yes | No | No |
| Add / edit / delete books | Yes | No | No |
| Delete any account | Yes | No | No |
| See dashboard | Yes | Yes | Yes |
| Edit own information | Yes | Yes | Yes |
| Delete own account | Yes | - | - |

## Campus & Workspace Preview

![Alderbrook University Courtyard](./src/assets/images/campus_courtyard_detail_1797802977272.jpg)

- **Login Page** — Focused institutional sign-in screen backed by Google Sign-In, also reachable anytime from the sidebar while signed in.
- **Dashboard** — Campus metrics (`Students`, `Teachers`, `Book Titles`, `Available Copies`), recent library additions, personal account record, and optional one-click sample data seeding for Administrators.
- **IDs & Accounts** *(Admin only)* — Generate and manage structured Student (`STU-YYYY-NNN`) and Teacher (`TCH-YYYY-NNN`) IDs, toggle active/inactive status, revoke linked Google sign-ins, and delete accounts.
- **Library Catalog** — Searchable catalog with category filtering, shelf codes, copy availability, and full Admin CRUD controls.
- **My Profile** — Update personal contact and academic details while keeping assigned roles and university IDs locked; Administrators can delete their own account after fresh verification.
- **Security & Audit** *(Admin only)* — Review active portal safeguards and inspect the append-only activity log.

## Security Safeguards

- Strict Firestore security rules enforcing verified email authentication, role isolation, field-level validation, and private PII access boundaries.
- Append-only `auditLogs` collection recording account, book, profile, and session events without allowing edits or deletions.
- Automatic 15-minute idle session timeout with a 60-second warning dialog.
- Inactive account lockout blocking profile edits and portal access for deactivated users.
- Typed `DELETE` confirmation for account removal and fresh Google re-authentication before deleting an administrator's own account.
- Input control-character sanitization plus strict regex validation for university IDs, emails, phone numbers, and ISBNs.

## Database Collections

- `admins/{userId}` — Trusted administrator marker documents.
- `accounts/{accountId}` — Institutional ID registry and private profile data.
- `books/{bookId}` — University library catalog readable by verified users and editable only by admins.
- `stats/overview` — Non-PII aggregate campus counters for dashboard KPIs.
- `auditLogs/{logId}` — Immutable security and activity audit entries.

## Local Development

```bash
npm install
npm run dev
```

## Build & Type Check

```bash
npm run lint
npm run build
```

> Before sharing the portal broadly, review and customize `firestore.rules` to match your institution's policies.
