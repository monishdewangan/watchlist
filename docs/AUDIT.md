# Accessibility, Security, Visual & Performance Audit

**Application:** Watchlist (`monishdewangan.github.io/watchlist/`)  
**Baseline State:** Pre-v2.0.0 static build (`6b29bbb` on `origin/main`)  
**Final Verification:** Verified locally against real Chromium/Chrome via `axe-core` (`^4.14.1`), Lighthouse CI (`@lhci/cli`), Playwright (`npm run test:e2e`), Node test runner (`npm run test:unit`), ESLint, Prettier, and programmatic WCAG contrast verification.

---

## Executive Summary (Before vs After)

| Metric                                                    | Baseline (Before)                      | Upgraded (After)                                             | Notes                                                        |
| --------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| `axe-core` WCAG 2.2 AA violations (390px Light)           | 190 (`185` contrast, `5` region)       | **0** (`45` checks pass)                                     | Verified under real CSP via `tests/e2e/test_a11y.py`         |
| `axe-core` WCAG 2.2 AA violations (390px Dark)            | —                                      | **0** (`45` checks pass)                                     | Verified under real CSP via `tests/e2e/test_a11y.py`         |
| `axe-core` WCAG 2.2 AA violations (1280px Light)          | 293 (`288` contrast, `5` region)       | **0** (`44` checks pass)                                     | Verified under real CSP via `tests/e2e/test_a11y.py`         |
| `axe-core` WCAG 2.2 AA violations (1280px Dark)           | —                                      | **0** (`44` checks pass)                                     | Verified under real CSP via `tests/e2e/test_a11y.py`         |
| Lighthouse CI Mobile (`lhci collect`)                     | Not run                                | **Perf 95–98 / A11y 100 / BP 100 / SEO 100**                 | `CLS = 0.00018`, passes `>= 95` assertions                   |
| Lighthouse CI Desktop (`--settings.preset=desktop`)       | Not run                                | **Perf 100 / A11y 100 / BP 100 / SEO 100**                   | `CLS = 0.00042`, passes `>= 95` assertions                   |
| Horizontal overflow (`320px`, `390px`, `768px`, `1280px`) | None (`0px`)                           | **None (`0px`)**                                             | Verified at all 4 widths in Light & Dark                     |
| Light Primary Button contrast (`#ffffff` on `#b45309`)    | `3.19:1` (`#d97706`) — **FAIL**        | **`5.02:1`** — **PASS AA**                                   | Verified programmatically                                    |
| Light Category Text contrast                              | `1.92:1` – `2.72:1` — **FAIL**         | **`7.56:1` – `10.95:1`** — **PASS AAA/AA**                   | Dedicated dark chip text tokens                              |
| Keyboard Star Rating                                      | Non-focusable `<span>`                 | **Real `role="radiogroup"`** (`ArrowLeft/Right`, `Home/End`) | Updates DOM in-place without list rebuild                    |
| Trailer Links per Card                                    | 2 identical YouTube links              | **1 clear accessible link**                                  | `aria-label="Watch trailer for …"`                           |
| Security: Inline JS Handlers                              | Dozens (`onclick`, `onmouseenter`)     | **0 inline handlers**                                        | Event delegation (`data-action`) + strict CSP                |
| Security: Client PAT Tokens                               | GitHub PAT stored in `localStorage`    | **Removed & purged**                                         | Per-user Firestore Rules (`firestore.rules`)                 |
| Cloud Sync Model                                          | Whole-doc array overwrite + compat SDK | **Per-item subcollection + tombstones + dynamic loader**     | Firebase v10.14.1 Modular ESM, optional guest/local fallback |
| Mobile `390px` `DOMContentLoaded` & Initial DOM           | `543ms` (`2,244` nodes compat)         | **`128ms` (Light) / `163ms` (Dark)** (`2,265` nodes)         | Compact List default, `PAGE_SIZE = 60` (`>120` paginated)    |

---

## Contrast Verification Results (Programmatic Check)

Every checked foreground/background semantic pair passes WCAG 2.2 Level AA (`>= 4.5:1` for normal text):

| Token Pair                                            | Contrast Ratio | WCAG Status |
| ----------------------------------------------------- | -------------- | ----------- |
| Light primary button (`#ffffff` on `#b45309`)         | **5.02:1**     | AA Pass     |
| Light link / rating (`#92400e` on `#ffffff`)          | **7.09:1**     | AAA Pass    |
| Light body text (`#1e293b` on `#ffffff`)              | **14.63:1**    | AAA Pass    |
| Light muted text (`#475569` on `#ffffff`)             | **7.58:1**     | AAA Pass    |
| Light Anime chip text (`#831843` on `#ffffff`)        | **9.65:1**     | AAA Pass    |
| Light Anime Movies chip text (`#4c1d95` on `#ffffff`) | **10.95:1**    | AAA Pass    |
| Light Movies chip text (`#713f12` on `#ffffff`)       | **8.67:1**     | AAA Pass    |
| Light Movie Series chip text (`#075985` on `#ffffff`) | **7.56:1**     | AAA Pass    |
| Light Web Series chip text (`#065f46` on `#ffffff`)   | **7.68:1**     | AAA Pass    |
| Light K-Dramas chip text (`#7c2d12` on `#ffffff`)     | **9.37:1**     | AAA Pass    |
| Dark primary button (`#111827` on `#f59e0b`)          | **8.26:1**     | AAA Pass    |
| Dark link / rating (`#fbbf24` on `#151720`)           | **10.70:1**    | AAA Pass    |
| Dark body text (`#f1f5f9` on `#151720`)               | **16.31:1**    | AAA Pass    |
| Dark muted text (`#a3acb9` on `#151720`)              | **7.79:1**     | AAA Pass    |

---

## Baseline Claims Verified in Phase 1

- **Confirmed:** Inline handlers everywhere, no CSP, GitHub PAT sync present, weak light-mode contrast, non-keyboard star ratings, 2 trailer links/card, dangling `"·"` metadata text, guest seed leaking personal watched titles, compat Firebase SDK with whole-document array overwrite, blank-year sorting bug in `y-asc`, and unguarded `importData`.
- **Corrected vs Original Prompt Assumptions:**
  1. The `◐` theme toggle button was **not clipped** on Windows Chrome (`38x38` box, `36x36` scroll), and was upgraded to `<svg>` sun/moon icons (`#ic-sun` / `#ic-moon`).
  2. Viewport `320px` already had **no horizontal overflow** (`hasHorizontalOverflow: false`), preserved after removing the overlapping mobile FAB so a single inline `+ Add` control remains across `320px`, `390px`, `768px`, and `1280px`.

---

## Verification & Environment Scope

- **Verified locally (reproducible via `package.json` scripts):**
  - `npm run lint` (ESLint across `js/`, `worker/`, `tests/`)
  - `npm run format:check` (Prettier style check across HTML/CSS/MD/JSON/JS/MJS)
  - `npm run test:unit` (`tests/unit/watchlist.test.mjs` — normalization, duplicate detection, metadata merge without bumping user `updatedAt`, sort comparators, and tombstones)
  - `npm run test:e2e` (`tests/e2e/run_all.py`):
    - `tests/e2e/test_watchlist.py`: core CRUD, search, undo, export, blocked `www.gstatic.com` Guest/Local fallback + Retry, and single non-overlapping `+ Add` button at `320px` / `390px` / `768px` (Light & Dark)
    - `tests/e2e/test_sync_and_account.py`: mocked two-device subcollection sync + tombstones, legacy single-document migration, re-auth-first account deletion (cancellation & partial deletion recovery)
    - `tests/e2e/test_flows_and_perf.py`: starter-only seeding, duplicate/category prompt flows, import preview/merge/replace/undo, Compact List default + compact poster placeholders, metadata merge preserving user edits, ES modules, PWA manifest/SW, and pagination over 300 items
    - `tests/e2e/test_a11y.py`: `axe-core` under real CSP in Light & Dark (`390px` & `1280px`), `>= 44px` mobile touch targets, roving `radiogroup` stars, tablist navigation, dialog focus traps, `?`/`n`/`g t`/`g w` shortcuts, pre-paint `js/theme-init.js`, and Playwright `aria_snapshot()` ARIA tree checks
    - `tests/e2e/test_visual_regression.py`: horizontal overflow (`0px`), `CLS < 0.05`, visible rows without scroll at `390×844`, and `0` console/page errors across `320px`–`1920px` (Light/Dark, List/Posters)
  - `npx lhci collect --staticDistDir=.` (Mobile & `--settings.preset=desktop`) + `npx lhci assert` (`lighthouserc.json`)
- **Offline / Service Worker boundary:**
  - `sw.js` caches only same-origin static files (`index.html`, `404.html`, `style.css`, `js/*.js`, `assets/fonts/*.woff2`, `assets/logo.svg`, `data/seed.json`, `manifest.webmanifest`) so offline reloads work cleanly in Guest/Local mode (`localStorage`). Cross-origin Firebase ESM modules (`www.gstatic.com`) are not cached by `sw.js`; when offline or blocked, `js/firebase-sdk.js` fails gracefully and surfaces a non-blocking **Cloud sync unavailable** banner with Retry.
- **Unrun locally:**
  - `npm run test:rules` (`tests/rules/firestore.rules.test.mjs` via `npx -y firebase-tools@13.31.1 emulators:exec --only firestore "npm run test:rules"`) requires a Java JRE/JDK, which is not installed on this Windows workstation (configured in GitHub Actions CI).
  - Real assistive-tech speech testing with NVDA / VoiceOver (automated verification covered `axe-core` + `aria_snapshot()` ARIA tree).

---

## Visual Verification & Retained Captures

- Final desktop and mobile captures (`1280px` and `390px` in light & dark modes) live in [`docs/screenshots/after/`](screenshots/after/).
- Ongoing layout, overflow, CLS, and ARIA verification across `320px`–`1920px` runs live via [`tests/e2e/test_visual_regression.py`](../tests/e2e/test_visual_regression.py) and [`tests/e2e/test_a11y.py`](../tests/e2e/test_a11y.py).

## Independent verification (v2.0.1)

Re-measured from a clean copy with `npm ci`, a local static server, and Playwright Chromium. The sandbox had no access to Google's CDN, Jikan or TMDB, so the app ran in its offline/guest fallback.

| Check                                                                           | Result                                                                                       |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `npm ci`, ESLint, Prettier `--check`                                            | Pass                                                                                         |
| Unit tests (`npm run test:unit`)                                                | 10 / 10 pass                                                                                 |
| E2E (`npm run test:e2e`, all 5 suites)                                          | Pass, including account-deletion and sync-safety suites                                      |
| axe-core (WCAG 2.2 A/AA + best-practice), 320/390/768/1280/1920 px × light/dark | 0 violations in all 10 combinations                                                          |
| Horizontal overflow at the same 10 combinations                                 | 0 px                                                                                         |
| Layout shift (PerformanceObserver) at 390 and 1280 px                           | 0                                                                                            |
| Lighthouse mobile                                                               | Performance 97, Accessibility 100, Best Practices 96, SEO 100 (LCP 1.9 s, TBT 170 ms, CLS 0) |
| Lighthouse desktop                                                              | Performance 100, Accessibility 100, Best Practices 96, SEO 100 (LCP 0.4 s, TBT 0 ms, CLS 0)  |

Best Practices 96 reflects console errors from the blocked third-party hosts in that environment; it is expected to be higher with normal network access, but that was not measured.

### Not verified in that environment

- Firestore security-rules tests (`npm run test:rules`) need the Firebase emulator (Java and a download from Google), so they were not run. The rules and the fields written by `js/sync.js` were compared by reading and match.
- Real Firebase sign-in, Google popup sign-in, and the legacy single-document migration against a live project.
- Jikan poster fetching and the optional TMDB Worker against the live services.
