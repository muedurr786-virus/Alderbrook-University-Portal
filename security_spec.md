# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every undefined collection/document path denies all reads and writes.
2. **Verified Identity**: All read/write access (beyond auth state) requires `request.auth != null && request.auth.token.email_verified == true`.
3. **RBAC Authority**: Only verified bootstrapped admin (`hridoynecit@gmail.com`) or users with a document in `/admins/{uid}` satisfy `isAdmin()`. Client role fields never grant admin rights.
4. **Account Provisioning & Deletion**: Only `isAdmin()` can create or delete documents in `/accounts/{accountId}`. Students and Teachers cannot create IDs or delete any account (including their own).
5. **PII Isolation**: Only `isAdmin()`, the matching `linkedUid`, or the matching verified `email` may `get` or `list` an account document in `/accounts/{accountId}`.
6. **Immutable RBAC Fields**: Students and Teachers can only update `fullName`, `department`, `programOrTitle`, `officeOrYear`, `phone`, `bio`, `updatedAt` (or perform a one-time `linkedUid` bind when `linkedUid == ''` and email matches). `role`, `universityId`, `email`, `status`, `createdBy`, `createdAt` remain strictly immutable.
7. **Library Catalog Protection**: Verified users may read/list `/books/{bookId}` where `resource.data.isCatalogItem == true`. Only `isAdmin()` can create, update, or delete books.
8. **Temporal & Structural Integrity**: `createdAt`/`updatedAt` strictly equal `request.time`. All strings have `.size()` bounds. `availableCopies <= totalCopies`. Strict `hasAll`/`hasOnly` keys on every write and `affectedKeys().hasOnly(...)` on every update.

## 2. The "Dirty Dozen" Attack Payloads

1. **Unverified Admin Email Spoof**: `{ userId: "uid1", email: "hridoynecit@gmail.com", email_verified: false }` creating `/admins/uid1` -> **DENIED**.
2. **Student Self-Promotion to Admin**: Student updates `/accounts/stu1` with `{ role: "admin" }` -> **DENIED**.
3. **Student Creating Teacher ID**: Student creates `/accounts/tch99` with `{ role: "teacher", universityId: "TCH-2026-099", ... }` -> **DENIED**.
4. **Student Deleting Own Account**: Student deletes `/accounts/stu1` -> **DENIED**.
5. **Teacher Deleting Student Account**: Teacher deletes `/accounts/stu1` -> **DENIED**.
6. **Student Reading Another Student PII**: Student queries `GET /accounts/stu2` -> **DENIED**.
7. **Blanket Account Scraping**: Student calls `list /accounts` without `email == self` or `linkedUid == self` -> **DENIED**.
8. **Teacher Adding Library Book**: Teacher creates `/books/b99` -> **DENIED**.
9. **Student Updating Book Copy Count**: Student updates `/books/b1` with `{ availableCopies: 999 }` -> **DENIED**.
10. **Shadow Field Injection**: Admin creates `/books/b2` with extra field `{ isFeatured: true }` -> **DENIED** (`hasOnly`).
11. **Oversized ID Poisoning**: Admin creates `/books/<1500-char-id>` -> **DENIED** (`isValidId`).
12. **Client Timestamp Forgery / Invalid Inventory**: Admin creates `/books/b3` with `{ totalCopies: 2, availableCopies: 5, createdAt: "2020-01-01" }` -> **DENIED**.
