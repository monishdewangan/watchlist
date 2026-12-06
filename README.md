# Watchlist

A zero-build, production-grade personal watchlist web application for **Anime Series, Anime Movies, Movies, Movie Series, Web Series, and K-Dramas**, featuring real-time multi-device cloud sync via Firebase Auth & Firestore, offline PWA support, and WCAG 2.2 AA accessibility.

---

## Screenshots

| Desktop Dark (`1280px`)                                 | Desktop Light (`1280px`)                                  |
| ------------------------------------------------------- | --------------------------------------------------------- |
| ![Desktop Dark](docs/screenshots/after/1280px-dark.png) | ![Desktop Light](docs/screenshots/after/1280px-light.png) |

| Mobile Light (`390px`)                                  | Mobile Dark (`390px`)                                 |
| ------------------------------------------------------- | ----------------------------------------------------- |
| ![Mobile Light](docs/screenshots/after/390px-light.png) | ![Mobile Dark](docs/screenshots/after/390px-dark.png) |

---

## Key Features

- **Zero-Build Native ES Modules:** Runs directly from static files on GitHub Pages with no bundler required (`js/main.js`).
- **Per-Item Cloud Sync + Optional Dynamic SDK:** Built on Firebase v10.14.1 Modular SDK (`watchlists/{uid}/items/{id}`) loaded dynamically (`js/firebase-sdk.js`) with monotonic `updatedAt` resolution, soft-delete tombstones, persistent IndexedDB cache, honest sync indicators (`Offline`, `Saving`, `Synced`, `Error` + Retry), and one-time legacy doc migration. If `www.gstatic.com` is unreachable or blocked, the app still runs cleanly in Guest/Local mode with a Retry banner.
- **Account Safety & Privacy:** Google & Email/Password sign-in with friendly error mapping, email verification reminders, strict `firestore.rules`, Content Security Policy (`index.html`), and re-auth-first **Delete Account & Data** flow.
- **Three Calm Views & Custom Brand Typography:** Self-hosted `Fraunces` & `Plus Jakarta Sans` WOFF2 fonts with tuned fallbacks, custom SVG cinema mark (`assets/logo.svg`), **List** (default), **Compact**, and **Poster Grid** (`2–6` responsive columns) views with designed typographic tiles when posters are absent, and top-10 curated priority ranks.
- **Command-Palette Quick Add, Detail Sheet & Insights:** Press `Ctrl/Cmd+K` or `n` for live Jikan/TMDB lookup; click any card for a responsive Detail sheet (side drawer on desktop, swipeable bottom sheet on mobile, `?item=` deep-links) to log ratings, watched dates, and notes; explore **Your watching** pure-SVG analytics and **Surprise me** category/length draw filters.
- **Keyboard-First & Accessible (`axe-core` 0 violations):** Pre-paint theme loader (`js/theme-init.js` for System/Light/Dark without FOUC), `forced-colors` support, `?` shortcut overlay (`/` search, `n` new, `g t` / `g w` lists, `Esc`), roving `radiogroup` stars, mobile touch swipe gestures with Undo toast, `>= 44px` mobile touch targets, and `>= 4.5:1` WCAG 2.2 AA contrast.
- **Smart Duplicate Handling, Previews & Printable Backups:** Case/punctuation-insensitive duplicate detection with jump-to-existing, JSON backup import preview (**Merge** or **Replace**) with **Undo**, `.txt`/`.csv`/`.json` exports, clean `@media print` stylesheet, and [`404.html`](404.html).
- **PWA & Local Offline Mode:** Installable `manifest.webmanifest`, service worker (`sw.js`) caching same-origin static assets for Guest/Local offline use (`localStorage`; cross-origin `www.gstatic.com` Firebase modules are not cached by `sw.js`), Open Graph / Twitter cards, and `<noscript>` fallback.

---

## Architecture

```mermaid
flowchart LR
  UI["index.html + style.css (Design Tokens & SVG Sprite)"] --> Main["js/main.js (Actions & Event Delegation)"]
  Main --> State["js/state.js (State & Monotonic Clocks)"]
  Main --> Render["js/render.js (Keyed Cards & Pagination)"]
  Main --> Auth["js/auth.js (Firebase v10 Auth)"]
  Main --> Export["js/export.js (TXT/CSV/JSON & Merge)"]
  Render --> Meta["js/metadata.js (Jikan + Optional TMDB Proxy)"]
  Storage["js/storage.js (localStorage & Pending Queue)"] --> Sync["js/sync.js (Firestore items/ Subcollection)"]
  Data["js/data.js + data/seed.json (Pure Schema & Seed)"] --> Main
  Data --> Storage
  Meta -. "optional" .-> Worker["worker/tmdb-proxy.js (Cloudflare Worker)"]
```

---

## Firebase Setup & Security Rules

1. **Authorised Domains:** In Firebase Console → **Authentication → Settings → Authorized domains**, verify `monishdewangan.github.io` (and `localhost` / `127.0.0.1` for local dev) are listed.
2. **Third-Party Storage & Google Sign-In (Safari / Chrome):** On static GitHub Pages (`github.io`), Firebase's `authDomain` (`watchlist-2005.firebaseapp.com`) is cross-origin, so browsers enforcing third-party storage partitioning (Safari ITP, Chrome strict/incognito profiles) block `signInWithRedirect` unless `/__/auth/` is reverse-proxied on the same origin. `signInWithPopup` triggered synchronously from button click works across Chrome and Safari when popups are permitted.
3. **Deploy Security Rules (`firestore.rules`):** Run `firebase deploy --only firestore:rules`, or paste [`firestore.rules`](firestore.rules) into **Firestore Database → Rules** and click **Publish**. Rules restrict access strictly to `request.auth.uid == userId`, validate schema types/lengths/ratings (including optional `note`, `watchedAt`, and `'compact'` layout), and deny all other collections. **Deploy updated rules before shipping any client update that writes newly added schema fields.**

---

## Optional TMDB Poster Proxy

Anime posters work out of the box via Jikan (no API key). For Movies, Movie Series, Web Series, and K-Dramas, see [`worker/README.md`](worker/README.md), deploy [`worker/tmdb-proxy.js`](worker/tmdb-proxy.js) to Cloudflare Workers, and set `TMDB_PROXY_URL` in [`js/data.js`](js/data.js) (left empty by default until deployed). No TMDB keys are stored in this repository.

> Metadata & posters powered by [Jikan](https://jikan.moe/) and [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.

---

## Running Locally & Tests

Serve static files with Python (or any static server):

```bash
python -m http.server 8000
# Visit http://localhost:8000
```

Run tests locally / in CI (`.github/workflows/ci.yml`):

```bash
npm ci
npm run lint              # ESLint over js/, worker/, tests/
npm run format:check      # Prettier formatting check
npm run test:unit         # Node unit tests (tests/unit/watchlist.test.mjs)
npm run test:e2e          # Playwright E2E suite
npx -y firebase-tools@13.31.1 emulators:exec --only firestore "npm run test:rules"
npm run lhci              # Lighthouse CI (>= 95 across all 4 categories)
```

### GitHub Pages Deployment (`CI & Deploy to GitHub Pages`)

- In repository **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions** (not "Deploy from a branch") so `.github/workflows/ci.yml` can upload and deploy `_site`.
- Because `deploy` has `needs: quality`, **if any check in `quality` fails** (lint, formatting, unit tests, E2E, Firestore rules, or Lighthouse budgets), the deploy job is skipped and the live site stays safely on the previous passing deployment.

---

## Privacy & Roadmap

- **Privacy:** Signed-out lists stay strictly in browser `localStorage`. Signed-in lists are stored solely under your private `watchlists/{uid}` path in Firestore. Zero analytics or trackers are loaded. Delete your account and all cloud/local data anytime via **Account → Delete My Account and Data**. See [`SECURITY.md`](SECURITY.md).
- **Roadmap:** Custom list tags and read-only list sharing snapshots.
