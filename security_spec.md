# Security Specification — Rajshahi AI 3rd Batch Content Writer

## 1. Data Invariants
1. **Identity Integrity**: A user document `/users/{userId}` can only be created by `request.auth.uid == userId` with `role == 'user'` and `status == 'active'`. Users cannot self-assign `role == 'admin'` or alter their own `role` or `status`.
2. **PII Isolation**: User profiles contain email addresses. Only the owning user (`request.auth.uid == userId`) or a verified administrator (`isAdmin()`) may read `/users/{userId}`. Only `isAdmin()` may list `/users`.
3. **Private Document Ownership**: Documents (`/documents/{docId}`), generation history (`/generation_history/{historyId}`), prompt library items (`/prompt_library/{promptId}`), and user preferences (`/user_preferences/{userId}`) are strictly scoped to `userId == request.auth.uid`. List queries must enforce `resource.data.userId == request.auth.uid` (or `isAdmin()`).
4. **Template Access Control**: Templates in `/templates/{templateId}` can only be marked `isPublic: true` by verified admins (`isAdmin()`). Standard verified users may only create/edit/delete private templates (`userId == request.auth.uid && isPublic == false`).
5. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps on write must equal `request.time`. `createdAt` and `userId`/`uid` are immutable on update.
6. **Verified User Gate**: All user-initiated writes require `request.auth != null && request.auth.token.email_verified == true`.
7. **Admin Authorization**: `isAdmin()` requires `request.auth != null && request.auth.token.email_verified == true` AND either the bootstrapped verified admin email or an existing `/admins/$(request.auth.uid)` record.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Promotion on Registration**: `CREATE /users/{uid}` with `{ role: "admin", ... }` -> `PERMISSION_DENIED`.
2. **Role Escalation on Profile Update**: `UPDATE /users/{uid}` changing `role` from `"user"` to `"admin"` -> `PERMISSION_DENIED`.
3. **Suspended Account Reactivation by Self**: `UPDATE /users/{uid}` changing `status` from `"suspended"` to `"active"` -> `PERMISSION_DENIED`.
4. **Unverified Email Spoof**: `CREATE /documents/{id}` with `email_verified: false` claiming admin email -> `PERMISSION_DENIED`.
5. **Cross-User Document Theft**: `GET /documents/{otherDocId}` where `resource.data.userId != request.auth.uid` -> `PERMISSION_DENIED`.
6. **Blanket User PII Scrape**: `LIST /users` by non-admin user -> `PERMISSION_DENIED`.
7. **Shadow Ghost Field Injection**: `CREATE /documents/{id}` with extra field `isFeatured: true` -> `PERMISSION_DENIED`.
8. **ID Poisoning Attack**: `CREATE /documents/{1500-char-invalid-id}` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: `CREATE /documents/{id}` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
10. **Public Template Hijack**: `CREATE /templates/{id}` by non-admin with `isPublic: true` -> `PERMISSION_DENIED`.
11. **Admin Settings Tampering**: `UPDATE /admin_settings/platform` by non-admin -> `PERMISSION_DENIED`.
12. **Error Log Exfiltration**: `LIST /error_logs` by non-admin -> `PERMISSION_DENIED`.
