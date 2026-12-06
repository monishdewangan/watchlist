# Monish’s Watchlist

A fast, clean, zero-build personal watchlist for Anime, Movies, Series, and K-Dramas with multi-user accounts and real-time cross-device sync.

## Live Website

[https://monishdewangan.github.io/watchlist/](https://monishdewangan.github.io/watchlist/)

## Features

- **Multi-User Cloud Accounts**: Sign in with Google or Email/Password (powered by Firebase Auth + Firestore) so every person gets their own private, real-time synced watchlist across all devices.
- **New-User Onboarding**: Start empty, load the curated starter list (0 watched), or migrate existing browser items.
- **Categories & Progress**: All, Anime Series, Anime Movies, Movies, Movie Series, Web Series, and K-Dramas with live completion bars.
- **Instant Search & Smart Match Hint**: Press `/` to search anywhere; if a title lives in another view or category, jump to it in one click.
- **Undo-Safe Actions**: Removing a title shows a quick **Undo** toast instead of interrupting with popups.
- **1-Click Download & Backup**: Export everything Watched & To Watch as `.txt`, `.csv`, or `.json`, plus optional GitHub Repo Sync inside Backup.
- **Trailers & Surprise Me**: Direct YouTube trailer links on every title and a random unwatched picker.
- **Dark / Light Theme**: Follows system theme with a manual toggle (`◐`).

## Run Locally

Open `index.html` directly in your browser, or run:

```powershell
python -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).
