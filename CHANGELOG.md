# Changelog

## [2.4.0] — 2026-12-26

### JioHotstar-First Priority Ordering

- Prioritized **JioHotstar** titles `#1` downward across `Movies` (`#1–#24`), `Movie Series` (`#1–#4`), and `Web Series` (`#1–#5`), while keeping exact relative recommendation ranks inside JioHotstar and other platforms.
- Placed `JioHotstar` first in `Watch on:` card chips, `STREAMING_PLATFORMS` / `#platformFilter`, and `sortByCuratedOrder` tie-breaks so JioHotstar picks lead both `All` and category views.
- Updated curated edition detection (`EDITION_KEY` v5) so returning browsers & signed-in accounts receive the 1-click prompt once, and bumped `sw.js` to `watchlist-shell-v17`.

## [2.3.0] — 2026-12-13

### Updated Catalog & Streaming Filters

- Re-ranked all 99 To Watch titles across every category (`#1` strongest recommendation downward) alongside the 67 Already Watched titles (`166` total, `40%` complete).
- Refreshed Anime Movies (`Tokyo Godfathers`, `The First Slam Dunk`, `Akira`, `Perfect Blue`, `Ghost in the Shell`, `Wolf Children`), Movies (`The Silence of the Lambs`, `Reservoir Dogs`, `12 Angry Men` at `#1`), Web Series (`True Detective, Season 1`), and K-Dramas (`Beyond Evil`, `My Mister` at `#1`).
- Updated streaming platforms (`Netflix`, `Prime Video`, `JioHotstar`, `SonyLIV`, `Apple TV`, `MUBI`, `Lionsgate Play`, `MGM+ add-on`, `Movie Sphere+`, `aha`) and date deadlines (`Dune` before Dec 18, `Knives Out` before Dec 27, `The Truman Show` before Dec 30).
- Updated signature detection (`EDITION_KEY` v4) so returning browsers & signed-in accounts on older lists get the 1-click update prompt once, and bumped `sw.js` to `watchlist-shell-v16`.

## [2.2.0] — 2026-12-12

### Curated List & Streaming Features

- Updated default watchlist data (`data/seed.json`) to the full 166-title Dec 2026 catalog: **67 Already Watched** and **99 To Watch** (`40%` complete) with streaming availability (`Netflix`, `Prime Video`, `JioHotstar`, `Crunchyroll`, `SonyLIV`, `Apple TV+`, `MUBI`), `†` verification tooltips, and release/expiry alerts.
- Added `#platformFilter` in the toolbar plus search matching across titles, years, and platform/notes; rendered accessible streaming badges and alerts cleanly on cards, Detail sheets, `.txt` exports, and **Your watching** Insights.
- Added non-destructive **"Preview & Apply"** curated update banner for returning browsers and **"Load Dec 2026 Watchlist (166 titles)"** in Backup & Export (syncs via Import Preview / Merge or Replace with Undo + Firestore tombstones), while preserving starter-only `To Watch` onboarding and reset options.
- Bumped service-worker cache to `watchlist-shell-v14` with network-first updates for HTML/CSS/JS/JSON and added a focused 1-click update modal for returning browsers/cloud accounts.

## [2.1.1] — 2026-12-11

### Updated

- Starter watchlist (`data/seed.json`): refined to the 40-title To-Watch Shortlist (v2) ranked by priority across Anime Series (6), Anime Movies (3), Movies (20), Movie Series (4), Web Series (5), and K-Dramas (2).
- Updated onboarding label for the curated 40-title shortlist and bumped service-worker cache to `v11` so returning visitors pick up the new starter seed immediately.

## [2.1.0] — 2026-12-06

### Design

- Header: progress summary moved into the header row on desktop (one fewer stacked row); the average rating only appears once something is rated; wordmark set entirely in Fraunces.
- Phones: unwatched rows get a one-tap circular check on the right, so about twice as many titles fit above the fold; the toolbar is now search on one row and sort + layout toggle on the next.
- Poster grid: every tile is a true 2:3 one-sheet. Titles without artwork get a category-tinted tile with a framed watermark initial instead of a landscape strip that repeated the title. The detail sheet uses the same tile (its category colours were previously undefined and rendered no background).
- Category chips, segmented controls, search, selects (custom chevron, native in forced-colors) and the Add bar share one control height and radius; Add now reads as a single composer.
- Cards are flat with a clear hover edge; "Watched" is a quiet secondary action; rows get a category-tinted initial tile.
- Faint header glow that fades out before the sticky controls; translucent blurred bottom nav on phones.

### Fixed

- Tile initials no longer break on titles that start with an emoji or other astral-plane character, and "A"/"An" are skipped like "The".
- Service-worker cache bumped to `v10` so returning visitors receive the new CSS/JS.

## [2.0.1] — 2026-12-06

### Fixed & Refined

- Header: the brand title no longer truncates on phones; "Surprise me" becomes icon-only at ≤480px (label kept for screen readers).
- Curated rank badges (`#1`…`#10`) now appear only inside a specific category, not in the mixed "All" view where they repeated six times.
- Desktop list view: actions sit beside the title instead of under it, so about 40% more titles fit above the fold.
- "Cloud sync unavailable" notice floats (bottom-right on desktop, above the bottom bar on mobile) instead of pushing the page down; measured CLS is now 0 in that state.
- E2E suites are hermetic: they no longer depend on live access to gstatic, so they pass offline and in CI without flakiness.
- Service-worker cache bumped to `v9` so returning visitors receive the new CSS/JS.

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
