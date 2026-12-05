# Monish’s Watchlist

A clean, minimalist personal watchlist for Anime, Movies, TV Series, and K-Dramas with permanent GitHub cross-device sync.

## Live Website

[https://monishdewangan.github.io/watchlist/](https://monishdewangan.github.io/watchlist/)

## Cross-Device Cloud Sync (GitHub)

Your changes sync permanently across your phone, laptop, and tablet using `data.json` on a dedicated `sync` branch in this repository:

1. Create a **Fine-grained Personal Access Token** at GitHub → **Settings → Developer settings → Personal access tokens**.
2. Grant **Contents: Read and write** access only to the `watchlist` repository.
3. Open the website on any device, click **☁️ Sync**, paste the token once, and click **Connect & Sync Now**.

Every watched toggle, star rating, or newly added title automatically saves to GitHub with version history and offline fallback.

## Features

- **All & Category Tabs**: View everything together or filter by Anime Series, Anime Movies, Movies, Movie Series, Web Series, and K-Dramas.
- **To Watch / Already Watched**: Switch views with live completion progress bars.
- **Search & Sort**: Filter instantly by title/year, sort by Curated Order, Year, Name, or Rating.
- **Trailers & Surprise Me**: One-click YouTube trailer links on every card, plus a random picker for tonight.
- **Rating**: Interactive 5-star ratings for watched titles.
- **Download & Backup**: 1-click download of all Watched and To Watch titles as a readable `.txt` file, spreadsheet `.csv`, or full `.json` backup.
- **Theme**: Automatic Dark / Light mode detection with a manual toggle (`◐`).

## How to Run Locally

Open `index.html` directly in your browser, or run:

```powershell
python -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).
