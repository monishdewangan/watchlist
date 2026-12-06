# Contributing

Thanks for helping improve Watchlist!

## Core Principles

1. **Zero required build step:** Keep all browser source under `index.html`, `style.css`, `sw.js`, and native ES modules in `js/`. Dev-only tooling (ESLint, Prettier, tests) must never be needed to serve the app on GitHub Pages.
2. **Accessible by default:** Maintain WCAG 2.2 AA contrast (`>= 4.5:1`), semantic landmarks, keyboard operability, focus trapping on dialogs, and `>= 44px` mobile touch targets.
3. **Zero tracking & zero secrets:** Never add analytics SDKs, third-party trackers, or API keys to the repository.

## Running Checks

```bash
npm ci
npm run lint
npm run test:unit
python -u tests/e2e/test_watchlist.py
```

For Firestore rules tests (requires Java + `firebase-tools`):

```bash
npx firebase-tools emulators:exec --only firestore "npm run test:rules"
```
