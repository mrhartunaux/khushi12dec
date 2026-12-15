# Security Specification — Secret-Code Room Rules

## 1. Data Invariants
- All private data lives under `/rooms/room-wearetogether` and its subcollections (`notes`, `bucket`).
- Listing `/rooms` is strictly denied (`allow list: if false`) so the room ID cannot be enumerated.
- Every read and write requires Firebase Auth (`request.auth != null`, using Anonymous Auth so no Google Login popup is needed).
- Every document write validates `roomCode == 'wearetogether'`, exact allowed keys (`hasAll` + `hasOnly`), strict string `.size()` limits, `authorUid == request.auth.uid` on creation, and `request.time` server timestamps.
- Subcollection creations verify parent room existence via `exists(...)` (Master Gate).
- Subcollection `list` rules explicitly validate `resource.data.roomCode == 'wearetogether'`.
