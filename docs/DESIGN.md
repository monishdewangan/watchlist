# Watchlist Design Brief & System Specification

**Product:** Watchlist (`monishdewangan.github.io/watchlist/`)  
**Architecture Constraint:** Zero-build static site on GitHub Pages (native ES modules + plain CSS + strict CSP + optional Firebase Auth/Firestore).

---

## 1. Who Uses This & Context

One primary owner (plus individual signed-in users via isolated `watchlists/{uid}` spaces) managing **150–400+ titles** across Anime Series, Anime Movies, Movies, Movie Series, Web Series, and K-Dramas. Usage happens predominantly **on a phone one-handed** on the couch or while hearing a recommendation, with occasional desktop curation, import/export backups, and two-device sync.

---

## 2. Jobs to Be Done

1. **Decide what to watch tonight (under 15 seconds):** Open on a phone, immediately see actual titles above the fold, narrow by category or length/mood with _Surprise me_, inspect runtime/overview/trailer in one sheet, and hit play externally.
2. **Mark watched and rate in two taps:** Tap the primary _Watched_ control (or swipe right on touch devices), give an optional 1–5 star rating in place without hunting through menus, with instant _Undo_.
3. **Add a title in seconds (`Ctrl/Cmd+K` or inline/bottom Add):** Search Jikan (and TMDB proxy when configured) live while typing, pick the real match so poster, year, and category land together cleanly, or fall back to manual add cleanly offline.

---

## 3. Five Design Principles

1. **List Is the Hero, Chrome Is Quiet:** Replace heavyweight summary blocks and loose header buttons with one compact inline progress strip, a slim single-row header, and a thumb-reachable mobile navigation bar so at least two title rows are immediately visible at `390×844`.
2. **One Category Signal, Zero Visual Noise:** Eliminate stacked redundant cues (left border + tinted badge + tinted monogram). Communicate category once cleanly and reserve priority ranks (`#1`–`#10`) strictly for top curated picks in curated order.
3. **Designed Absence Over Empty Scaffolding:** Titles without external artwork render bespoke typographic tiles in the display face over quiet slate/indigo/amber cinema washes rather than sparse letter monograms. Compact list remains default for fast scanning.
4. **Warm Projection in Quiet Rooms:** Deep cinema-slate dark mode (`#0b0c10`) and soft paper light mode (`#f8fafc`) anchored by a single restrained amber accent (`#b45309` light / `#f59e0b` dark) at WCAG 2.2 AA (`>= 4.5:1` text, `>= 3:1` controls).
5. **Linear Speed on Static Steel:** Self-hosted subsetted WOFF2 typography (`font-display: swap` + tuned metric fallbacks), View Transitions progressive enhancement, `120–250ms` tactile curves honoring `prefers-reduced-motion`, full keyboard shortcuts (`?`), and zero-dependency native DOM rendering.

---

## 4. Reference Products & Deliberate Borrowing

| Reference Product | What Is Borrowed                                                                                                                                                                            | What Is Left Out                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| **Letterboxd**    | Clean 2:3 poster framing with two-line clamped titles and quiet year/meta underneath; focused sheet inspection for notes/date/metadata; editorial serif/display warmth for cinema identity. | Social activity streams, follower counts, review feeds, and noisy promo banners. |
| **Trakt**         | Crisp separation between _To Watch_ queue and _Already Watched_ history across multi-format media (films + series + anime); compact inline completion ratio and average rating strips.      | Dense multi-panel calendar widgets and SaaS tier badges.                         |
| **Linear**        | Restrained obsidian/paper surfaces, command-palette Quick Add (`Ctrl/Cmd+K`), `?` keyboard shortcut reference, `g t` / `g w` chord navigation, focused `150–220ms` micro-transitions.       | Monochrome enterprise austerity that strips away film/anime warmth.              |

---

## 5. Architecture & Schema Evolution Notes

- Any optional item fields introduced during flows (`note` up to 500 chars and `watchedAt` ISO date for the Detail sheet, plus `'compact'` viewMode) preserve backward compatibility with existing `localStorage` payloads, `.json` backups, and Firestore docs (`firestore.rules` allowlists + unit/rules tests updated together).
- **Important deployment note:** Whenever `firestore.rules` changes, updated rules **must be deployed (`firebase deploy --only firestore:rules`) BEFORE publishing the client release** that writes `note`, `watchedAt`, or `'compact'` `viewMode`, or authenticated writes using those new fields will be rejected by Firestore.

---

## 6. Identity & Design Token System (Phase 1)

### Typography Pair (Self-Hosted WOFF2, SIL OFL 1.1)

- **Display Face (`--font-display`):** `Fraunces` (`700`, normal + italic, `18.2 KB` + `23.1 KB` subsetted Latin WOFF2 in `assets/fonts/`). Italic `700` gives titles/branding editorial warmth without generic template flatness; fallback metric overrides (`Fraunces Fallback`: `size-adjust: 106%`, `ascent-override: 92.26%`, `descent-override: 24.06%`) prevent swap jump.
- **UI Face (`--font-sans`):** `Plus Jakarta Sans` (`400`, `500`, `600`, `700`, `11.8–12.3 KB` each in `assets/fonts/`). Geometric-humanist proportions keep small metadata crisp at 12–14px; fallback metrics (`Plus Jakarta Sans Fallback`: `size-adjust: 103%`, `ascent-override: 100.78%`, `descent-override: 21.55%`) lock line heights cleanly.

### Brand Mark

- `assets/logo.svg` (`viewBox="0 0 64 64"`, dark obsidian frame `#12141d` + amber notched bookmark `#f59e0b` + centered play aperture) is used inline in the header (`#ic-brand`), as `<link rel="icon" type="image/svg+xml" href="assets/logo.svg">`, and rasterized cleanly for `favicon-32x32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, and `social-preview.png`.

### Token Architecture (`:root` in `style.css`)

- **Surfaces & Text:** Light (`#f8fafc` bg, `#ffffff` surface, `#1e293b` body, `#475569` muted), Dark (`#0b0c10` cinema obsidian bg, `#141720` surface, `#f1f5f9` body, `#a3acb9` muted).
- **Single Primary Accent:** `#b45309` / `#92400e` link (Light) and `#f59e0b` / `#fbbf24` link (Dark). Category colors appear as subtle single cues (small dot on `All` view or directional wash behind typographic fallback tiles).
- **Spacing / Radii / Motion:** `4px`–`40px` scale (`--space-1`..`--space-10`), `6px`–`9999px` radii (`--radius-xs`..`--radius-pill`), `120ms`–`240ms` easing (`--dur-instant`..`--dur-sheet`), `--max-w: 1380px`.
- **Visual Captures:** Representative desktop and mobile light/dark captures live in [`docs/screenshots/after/`](screenshots/after/); responsive viewports (`320px`–`1920px`) and all dialogs are verified dynamically by [`tests/e2e/test_visual_regression.py`](../tests/e2e/test_visual_regression.py) and [`tests/e2e/test_a11y.py`](../tests/e2e/test_a11y.py).
- **Accessibility & Performance Verification:** Verified with `axe-core` (`0` violations under real CSP), Playwright `aria_snapshot()` ARIA tree inspection, visual regression checks across `320px`–`1920px`, and Lighthouse CI (`Performance 95–98` mobile / `100` desktop, `Accessibility 100`, `Best Practices 100`, `SEO 100`, `CLS < 0.001`). Manual screen-reader speech output (NVDA/VoiceOver) and Java-dependent local Firestore Emulator (`npm run test:rules`) were not exercised on this workstation and are noted honestly in [`docs/AUDIT.md`](AUDIT.md).

---

## 7. v2.1 Design Layer

- **Density first:** progress lives in the header row; category chips, toolbar and composer share one 40px control height and 10–14px radii. On phones the primary row action is a 44px circular check at the right edge, which roughly doubles the titles visible above the fold.
- **Designed absence, v2:** a poster-less title is a true 2:3 one-sheet in the poster grid (category-tinted wash, inset frame, watermark initial drawn from `data-initial`) and a tinted initial tile in list/compact rows. The title appears once, under the tile.
- **One accent, one job:** amber is reserved for primary actions and the brand mark; the active status segment is a neutral raised pill (`--seg-active`).
- **Motion:** none on load; only press feedback (`scale(.97)`), already disabled under `prefers-reduced-motion`.
- **Known limits:** the colour-tinted tiles are decorative (`aria-hidden`); the watermark initial is generated content, so it is not announced and not contrast-tested by axe.
