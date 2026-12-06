# Monish’s Watchlist

A clean, minimalist personal watchlist for Anime, Movies, TV Series, and K-Dramas with multi-user cloud accounts and cross-device sync.

## Live Website

[https://monishdewangan.github.io/watchlist/](https://monishdewangan.github.io/watchlist/)

## Multi-User Accounts (Firebase Auth + Firestore)

Each user can sign in with **Google** or **Email/Password** to keep their own private watchlist synced in real time across all their devices:

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com) and register a Web App (`</>`).
2. Paste your `firebaseConfig` object into `FIREBASE_CONFIG` at the top of `script.js`.
3. In Firebase **Authentication → Sign-in method**, enable **Google** and **Email/Password**.
4. In **Authentication → Settings → Authorized domains**, add `monishdewangan.github.io`.
5. In **Firestore Database → Rules**, set per-user isolation rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /watchlists/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## Features

- **Per-User Cloud Accounts**: Google Sign-In & Email/Password with real-time cross-device sync and personalized branding.
- **New-Account Onboarding**: New users can start with a blank list, copy the curated starter list (0 watched), or keep their current browser items.
- **All & Category Tabs**: View everything together or filter by Anime Series, Anime Movies, Movies, Movie Series, Web Series, and K-Dramas.
- **Download & Backup**: 1-click download of all Watched and To Watch titles as a readable `.txt` file, spreadsheet `.csv`, or full `.json` backup.
- **Trailers & Surprise Me**: One-click YouTube trailer links on every card, plus a random picker for tonight.
- **Theme**: Automatic Dark / Light mode detection with a manual toggle (`◐`).

## How to Run Locally

Open `index.html` directly in your browser, or run:

```powershell
python -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).
