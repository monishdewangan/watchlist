# TMDB Cloudflare Worker Proxy

To display live poster artwork, runtime, genres, and community scores for **Movies**, **Movie Series**, **Web Series**, and **K-Dramas** without exposing a TMDB API key in this public static repository, deploy [`tmdb-proxy.js`](./tmdb-proxy.js) to Cloudflare Workers (free tier).

> **Note:** **Anime Series** and **Anime Movies** already fetch posters and metadata automatically with no proxy required via the public [Jikan API](https://api.jikan.moe/).

## Setup Steps

1. Sign up for a free TMDB account and request a **TMDB API Read Access Token** (`TMDB_READ_TOKEN`) or API key (`TMDB_API_KEY`).
2. Install Wrangler CLI (`npm i -g wrangler`) and log in (`wrangler login`).
3. Create a minimal `wrangler.toml` in a local deploy folder (or inside `worker/`):
   ```toml
   name = "watchlist-tmdb-proxy"
   main = "tmdb-proxy.js"
   compatibility_date = "2026-01-01"

   [vars]
   ALLOWED_ORIGINS = "https://monishdewangan.github.io,http://localhost:8000"
   ```
4. Store your TMDB secret securely (never commit it):
   ```bash
   wrangler secret put TMDB_READ_TOKEN
   ```
5. Deploy:
   ```bash
   wrangler deploy
   ```
6. Set the exported constant `TMDB_PROXY_URL` in [`js/data.js`](../js/data.js) to your deployed `https://watchlist-tmdb-proxy.<subdomain>.workers.dev` URL and commit cleanly. (It stays empty until a Worker is deployed.)
