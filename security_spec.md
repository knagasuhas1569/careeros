# CareerNova AI — Firestore Security Specification

## 1. Data Invariants
1. **Strict Owner & Email Verification Isolation**: All user data (`/users/{userId}`, `/users/{userId}/private/{docId}`, `/users/{userId}/workspace/{docId}`, `/users/{userId}/projects/{projectId}`, `/users/{userId}/messages/{messageId}`) is readable and writable exclusively when `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == userId`.
2. **PII Isolation**: Personal information (`fullName`, `email`, `country`, `state`, `ageRange`) lives exclusively in `/users/{userId}/private/profile` with zero cross-user read or list permissions.
3. **Master Gate Parent Sync**: Subcollections (`/private`, `/workspace`, `/projects`, `/messages`) verify parent `/users/{userId}` existence (`exists` or `existsAfter`) and match `ownerId == request.auth.uid`.
4. **Immutable Ownership & Temporal Integrity**: `ownerId` and `createdAt` cannot be modified after creation; `createdAt` must equal `request.time` on creation and `updatedAt` must equal `request.time` on both creation and update.
5. **Strict Key & Size Boundaries**: Every write enforces `keys().hasAll(...) && keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, and explicit string/list size limits to prevent shadow fields and payload bloat.

## 2. Dirty Dozen Security Test Payloads
1. **Unauthenticated Profile Read**: Read `/users/userA/private/profile` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-User Profile Read**: Authenticated `userB` reads `/users/userA/private/profile` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Authenticated `userA` with `email_verified: false` writes `/users/userA` -> `PERMISSION_DENIED`.
4. **OwnerId Spoofing on Create**: `userA` creates `/users/userA/projects/proj1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: `userA` creates `/users/userA` with extra `{ isAdmin: true }` -> `PERMISSION_DENIED`.
6. **Oversized Document ID Poisoning**: `userA` creates project with 300-char ID or invalid characters (`../evil`) -> `PERMISSION_DENIED`.
7. **Timestamp Forgery on Create**: `userA` creates `/users/userA` with backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Field Mutation on Update**: `userA` updates `/users/userA/projects/proj1` trying to change `createdAt` or `ownerId` -> `PERMISSION_DENIED`.
9. **Type Poisoning on Update**: `userA` updates `projects/proj1` setting `technologies` to a string instead of a bounded list -> `PERMISSION_DENIED`.
10. **Unbounded Array Exhaustion**: `userA` updates `workspace/state` with `completedTaskIds` exceeding 200 items -> `PERMISSION_DENIED`.
11. **Wildcard Collection Scraping (`list`)**: `userB` queries `collectionGroup('projects')` or lists `/users/userA/projects` -> `PERMISSION_DENIED`.
12. **XSS / Unsafe URL Scheme in Portfolio GitHub Link**: `userA` writes `githubUrl: "javascript:alert(1)"` -> `PERMISSION_DENIED` (enforced via URL prefix regex).
