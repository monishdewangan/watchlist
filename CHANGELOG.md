# Changelog

## [2.0.0] — 2026-12-06

### Security & Privacy

- Replaced inline event handlers and `innerHTML` templating with `data-action` delegation and safe DOM creation.
- Added strict Content-Security-Policy meta tag, UUIDv4 item IDs, schema validation for imports/storage/Firestore, friendly Firebase error mapping, email verification state, Privacy modal, and typed-confirmation Account Deletion.
- Removed legacy GitHub PAT sync (`localStorage` token storage purged automatically).
- Added strict `firestore.rules` validating schema fields and enforcing per-user ownership.

### Cloud Sync & Offline Resilience

- Migrated from Firebase compat SDK to Firebase v10.14.1 Modular ESM SDK with `initializeFirestore` multi-tab persistent cache.
- Replaced whole-document array overwrite with per-item subcollection sync (`watchlists/{uid}/items/{id}`), monotonic `updatedAt`, and soft-delete tombstones so concurrent multi-device edits never clobber or resurrect deleted items.
- Added one-time automatic migration from legacy single-document `watchlists/{uid}.items`.

### Visual Design, Accessibility & Architecture

- Achieved zero `axe-core` WCAG 2.2 AA violations across light and dark themes (`>= 4.5:1` contrast, keyboard star `radiogroup`, proper tablist ARIA, dialog focus traps, single trailer link per card, `>= 44px` mobile touch targets).
- Added Poster Grid and Compact List views, Lucide-style inline SVG icons, Jikan anime posters, optional Cloudflare Worker TMDB proxy (`worker/`), and match fixer modal.
- Split codebase into native ES modules (`js/*.js` + `data/seed.json`), added keyed DOM updates, >300 item pagination, PWA manifest + offline service worker (`sw.js`), Open Graph / Twitter cards, CI workflow, unit tests, rules tests, and Playwright E2E suite.

## [1.0.0] — Initial Release

- Static single-page watchlist with Firebase Auth/Firestore sync, categories, ratings, Surprise Me, and JSON/CSV/TXT export.
