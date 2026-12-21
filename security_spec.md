# Project Vara — Security Specification

## 1. Data Invariants
1. **Default Deny**: No path is readable or writable unless explicitly permitted by a matching rule.
2. **Flat Top-Level Collections**: `users/{uid}`, `stores/{storeId}`, `products/{productId}`, `orders/{orderId}`.
3. **PII Isolation**:
   - `users/{uid}` contains `email` and `phone`. Only the owner (`request.auth.uid == uid`) or verified admin can read or list it.
   - `orders/{orderId}` contains `buyerEmail` and `buyerPhone`. Only the `buyerId`, a vendor whose `storeId` is in `storeIds`, or a verified admin can read or list it.
4. **Prevent Self-Assigned Roles**:
   - On `users/{uid}` creation, non-admin users MUST have `role == 'buyer'` and `storeId == null`.
   - On `users/{uid}` update, non-admin users cannot alter `role`, `storeId`, `uid`, `email`, or `createdAt`.
5. **Store Approval Integrity**:
   - Public users can only read/list `stores` where `isApproved == true`.
   - Vendors cannot toggle `isApproved` on their own store; only a verified admin can approve or suspend stores.
6. **Product Ownership**:
   - Products can only be created, updated, or deleted by the owner of the referenced `storeId` (checked via `get(/databases/$(database)/documents/stores/$(storeId))`) or a verified admin.
   - `storeId` and `createdAt` are immutable after creation.
7. **Order Creation & State Machine**:
   - `buyerId` must equal `request.auth.uid`.
   - `items` must be a non-empty list capped at 25 items; `storeIds` must be a non-empty list capped at 10 unique store IDs.
   - `totalAmount` must be strictly positive (`> 0`) and finite (`<= 100000000`).
   - Status starts at `pending` and advances along `pending -> ready -> completed` (or `cancelled`). Terminal states (`completed`, `cancelled`) cannot be modified by non-admins.
8. **Temporal Integrity**: `createdAt` must equal `request.time` on creation and remain immutable on update.
9. **Path Variable Hardening**: Single-document `get`, `create`, `update`, and `delete` enforce `isValidId()` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Self-Privilege Escalation (Create)**: `POST /users/{uid}` with `{ role: 'admin', storeId: null, ... }` by non-admin.
2. **Self-Privilege Escalation (Update)**: `PATCH /users/{uid}` changing `role: 'vendor'` or `storeId: 'store-gadgets'`.
3. **Shadow Field Injection**: `POST /products/{id}` including an unexpected key `{ isFeatured: true }`.
4. **Cross-User PII Read**: Non-admin user reading `/users/{otherUid}`.
5. **Unapproved Store Leak**: Unauthenticated user reading `/stores/{pendingId}` where `isApproved: false`.
6. **Self-Approval Attack**: Vendor updating `/stores/{storeId}` with `{ isApproved: true }`.
7. **Cross-Vendor Product Sabotage**: Vendor A creating/deleting a product with `storeId: storeB`.
8. **Order Identity Spoofing**: Buyer creating `/orders/{id}` with `buyerId: 'victim_uid'`.
9. **Unbounded Array Bomb**: Buyer creating `/orders/{id}` with `items` length `> 25` or `storeIds` length `> 10`.
10. **Terminal State Reopen**: Vendor updating an order whose existing `status == 'completed'` back to `'pending'`.
11. **Timestamp Spoofing**: Creating any document with a client-supplied `createdAt` timestamp instead of `request.time`.
12. **Blanket Order Scraping**: Buyer querying `/orders` without `where('buyerId', '==', uid)`.
