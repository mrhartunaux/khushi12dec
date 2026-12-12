# Security Specification — Keepsake Firestore Rules

## 1. Data Invariants
- Only the single commemorative document `/keepsakes/khushi-12-dec-2026` can be read, created, or updated.
- Listing `/keepsakes` is strictly denied (`allow list: if false`) to prevent enumeration.
- Deleting keepsakes is strictly denied (`allow delete: if false`).
- All reads and writes require a verified authenticated user (`request.auth != null && request.auth.token.email_verified == true`).
- `updatedByUid` must always equal `request.auth.uid`, and `updatedAt` must always equal `request.time`.
- `replyNote` is bounded to `<= 200` chars; `acceptedAt` is bounded to `<= 40` chars.
- Only allowed keys (`accepted`, `acceptedAt`, `replyNote`, `updatedByUid`, `updatedAt`) may exist; shadow fields are rejected.
- Updates are restricted strictly to named actions (`Sign` or `Reply`).
