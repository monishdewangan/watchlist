# Security Policy

## Reporting a Vulnerability

If you discover a security or privacy issue in Watchlist, please open a private security advisory on GitHub or contact the maintainer directly rather than filing a public issue with exploit details.

## Security Architecture

- **Content Security Policy (CSP):** `index.html` ships with a strict `<meta http-equiv="Content-Security-Policy">` blocking inline scripts (`'unsafe-inline'` omitted), `object-src 'none'`, and restricting network origins to Firebase Auth/Firestore, Jikan, and optional `*.workers.dev` TMDB proxy domains.
- **No Inline Handlers or HTML Injection:** All DOM nodes are constructed via `document.createElement` and `textContent`; user actions use event delegation via `data-action` attributes.
- **Strict Payload Validation:** Every item read from `localStorage`, `.json` imports, or Firestore is sanitized against an explicit schema (UUIDv4 ids, category allowlist, bounded string lengths, `0–5` integer ratings, verified poster URL prefixes).
- **Firestore Security Rules (`firestore.rules`):** Restricts all reads/writes under `watchlists/{userId}` and `watchlists/{userId}/items/{itemId}` strictly to `request.auth.uid == userId`, validates field types and sizes, and denies all other collection paths.
- **No Repository Secrets:** Only public Firebase web configuration is present in `js/data.js`. TMDB lookups are routed through a standalone user-hosted Cloudflare Worker (`worker/tmdb-proxy.js`) so TMDB tokens remain server-side.
