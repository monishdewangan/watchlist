// ============================================================================
// Poster & Metadata Enrichment (Jikan for Anime + Optional TMDB Worker Proxy)
// ============================================================================

import { TMDB_PROXY_URL, getCategoryName, sanitizeTitle, sanitizeMeta } from './data.js';
import { state, runtime } from './state.js';
import { el, openDialog } from './ui.js';
import { save } from './storage.js';

let metaSyncHook = null;

export function setMetaSyncHook(fn) {
  metaSyncHook = fn;
}

export function isAnimeCat(cat) {
  return cat === 'anime' || cat === 'animem';
}

export function getConfiguredTmdbProxy() {
  return (TMDB_PROXY_URL || '').trim().replace(/\/+$/, '');
}

export async function fetchMetadataCandidates(query, category, year = '') {
  const cleanQ = sanitizeTitle(query).slice(0, 120);
  if (!cleanQ) return [];

  if (isAnimeCat(category)) {
    const typeFilter = category === 'animem' ? '&type=movie' : '';
    const url = `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(cleanQ)}&limit=6&sfw=true${typeFilter}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Jikan ${res.status}`);
    const data = await res.json();
    return (data.data || [])
      .map((a) => {
        const poster = a.images && a.images.jpg ? a.images.jpg.image_url || '' : '';
        const epText = a.episodes ? `${a.episodes} ep` : '';
        const clean = sanitizeMeta({
          source: 'jikan',
          sourceId: String(a.mal_id || ''),
          poster,
          genres: (a.genres || []).map((g) => g.name).slice(0, 3),
          runtime: category === 'animem' && a.duration ? a.duration.replace(/\s*per ep/i, '') : epText,
          score: a.score || 0,
          overview: a.synopsis || '',
          fetchedAt: Date.now(),
          failed: false
        });
        if (!clean) return null;
        return {
          meta: clean,
          title: a.title_english || a.title || cleanQ,
          year: a.year ? String(a.year) : a.aired?.prop?.from?.year ? String(a.aired.prop.from.year) : ''
        };
      })
      .filter(Boolean);
  }

  const proxy = getConfiguredTmdbProxy();
  if (!proxy) return [];
  const kind = category === 'web' || category === 'kdrama' ? 'tv' : 'multi';
  const yr = (year || '').slice(0, 4);
  const url = `${proxy}/search?q=${encodeURIComponent(cleanQ)}&kind=${kind}${yr ? `&year=${encodeURIComponent(yr)}` : ''}&details=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TMDB proxy ${res.status}`);
  const data = await res.json();
  return (data.results || [])
    .map((r) => {
      const clean = sanitizeMeta({ ...r, fetchedAt: Date.now(), failed: false });
      return clean ? { meta: clean, title: r.title || cleanQ, year: r.year || '' } : null;
    })
    .filter(Boolean);
}

export function scheduleMetadataEnrichment(visibleItems, onUpdated) {
  clearTimeout(runtime.enrichTimer);
  if (navigator.onLine === false) return;
  const proxyConfigured = Boolean(getConfiguredTmdbProxy());
  const candidates = visibleItems
    .filter((it) => !it.meta && !runtime.inflightMetaIds.has(it.id) && (isAnimeCat(it.c) || proxyConfigured))
    .slice(0, 6);

  if (!candidates.length) return;
  runtime.enrichTimer = setTimeout(async () => {
    for (const item of candidates) {
      if (navigator.onLine === false || document.hidden) break;
      if (item.meta || runtime.inflightMetaIds.has(item.id)) continue;
      runtime.inflightMetaIds.add(item.id);
      try {
        const list = await fetchMetadataCandidates(item.t, item.c, item.y);
        if (list.length > 0 && list[0].meta) {
          item.meta = list[0].meta;
          save(false);
          if (metaSyncHook) metaSyncHook(item);
        } else {
          item.meta = {
            source: isAnimeCat(item.c) ? 'jikan' : 'tmdb',
            sourceId: '',
            poster: '',
            genres: [],
            runtime: '',
            score: 0,
            overview: '',
            fetchedAt: Date.now(),
            failed: true
          };
          save(false);
        }
        if (onUpdated) onUpdated();
      } catch {
        // Silent fallback to monogram if offline or rate-limited
      } finally {
        runtime.inflightMetaIds.delete(item.id);
      }
      await new Promise((r) => setTimeout(r, 420));
    }
  }, 2800);
}

export async function runMatchSearch(query) {
  const item = state.items.find((x) => x.id === runtime.matchTargetItemId && !x.deleted);
  const resultsEl = document.getElementById('matchResults');
  if (!item || !resultsEl) return;
  resultsEl.textContent = '';

  if (!isAnimeCat(item.c) && !getConfiguredTmdbProxy()) {
    resultsEl.appendChild(
      el(
        'p',
        'dialog-desc compact',
        'Movie and series poster lookup isn’t enabled on this site yet. You can track anime artwork automatically or restore a backup.'
      )
    );
    return;
  }

  resultsEl.appendChild(el('p', 'dialog-desc compact', 'Searching…'));
  try {
    const matches = await fetchMetadataCandidates(query, item.c, item.y);
    resultsEl.textContent = '';
    if (!matches.length) {
      resultsEl.appendChild(el('p', 'dialog-desc compact', 'No matches found. Try a shorter title.'));
      return;
    }
    matches.forEach((m) => {
      const btn = el('button', 'match-row');
      btn.type = 'button';
      btn.dataset.action = 'pick-match';
      btn.dataset.meta = JSON.stringify(m.meta);
      const img = document.createElement('img');
      if (m.meta.poster) img.src = m.meta.poster;
      img.alt = '';
      const info = el('div', 'match-row-info');
      info.appendChild(el('div', 'match-row-title', m.title));
      const subParts = [m.year, m.meta.runtime, m.meta.score ? `${m.meta.score}/10` : ''].filter(Boolean);
      info.appendChild(el('div', 'match-row-meta', subParts.join(' · ') || m.meta.source.toUpperCase()));
      btn.append(img, info);
      resultsEl.appendChild(btn);
    });
  } catch {
    resultsEl.textContent = '';
    resultsEl.appendChild(el('p', 'dialog-desc compact', 'Could not reach metadata service right now.'));
  }
}

export function openMatchDialog(itemId) {
  const item = state.items.find((x) => x.id === itemId && !x.deleted);
  if (!item) return;
  runtime.matchTargetItemId = item.id;
  const label = document.getElementById('matchItemLabel');
  const qInput = document.getElementById('matchQueryInput');
  if (label) label.textContent = `Current item: “${item.t}” (${getCategoryName(item.c)})`;
  if (qInput) qInput.value = item.t;
  openDialog('matchDialog');
  runMatchSearch(item.t);
}

export async function searchQuickAddCatalog(query, preferredCat = '') {
  const cleanQ = sanitizeTitle(query).slice(0, 120);
  if (!cleanQ || navigator.onLine === false) return [];
  const results = [];
  const tasks = [];
  const proxy = getConfiguredTmdbProxy();

  if (!preferredCat || isAnimeCat(preferredCat) || !proxy) {
    tasks.push(
      fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(cleanQ)}&limit=5&sfw=true`)
        .then((r) => (r.ok ? r.json() : { data: [] }))
        .then((data) => {
          (data.data || []).forEach((a) => {
            const poster = a.images && a.images.jpg ? a.images.jpg.image_url || '' : '';
            const isMovie = String(a.type || '').toLowerCase() === 'movie';
            const cat =
              preferredCat && isAnimeCat(preferredCat) ? preferredCat : isMovie ? 'animem' : 'anime';
            const epText = a.episodes ? `${a.episodes} ep` : '';
            const meta = sanitizeMeta({
              source: 'jikan',
              sourceId: String(a.mal_id || ''),
              poster,
              genres: (a.genres || []).map((g) => g.name).slice(0, 3),
              runtime: isMovie && a.duration ? a.duration.replace(/\s*per ep/i, '') : epText,
              score: a.score || 0,
              overview: a.synopsis || '',
              fetchedAt: Date.now(),
              failed: false
            });
            if (!meta) return;
            const year = a.year
              ? String(a.year)
              : a.aired?.prop?.from?.year
                ? String(a.aired.prop.from.year)
                : '';
            results.push({
              title: a.title_english || a.title || cleanQ,
              year,
              category: cat,
              meta
            });
          });
        })
        .catch(() => {})
    );
  }

  if (proxy && (!preferredCat || !isAnimeCat(preferredCat))) {
    const kind = preferredCat === 'web' || preferredCat === 'kdrama' ? 'tv' : 'multi';
    tasks.push(
      fetch(`${proxy}/search?q=${encodeURIComponent(cleanQ)}&kind=${kind}&details=1`)
        .then((r) => (r.ok ? r.json() : { results: [] }))
        .then((data) => {
          (data.results || []).slice(0, 5).forEach((r) => {
            const meta = sanitizeMeta({ ...r, fetchedAt: Date.now(), failed: false });
            if (!meta) return;
            const cat =
              preferredCat && !isAnimeCat(preferredCat)
                ? preferredCat
                : r.mediaType === 'tv'
                  ? 'web'
                  : 'movies';
            results.push({
              title: r.title || cleanQ,
              year: r.year || '',
              category: cat,
              meta
            });
          });
        })
        .catch(() => {})
    );
  }

  await Promise.all(tasks);
  return results.slice(0, 8);
}
