/**
 * Cloudflare Worker proxy for TMDB metadata & poster lookups.
 * Keeps TMDB_API_READ_TOKEN (v4 Bearer) or TMDB_API_KEY (v3) off the client.
 *
 * Endpoints:
 *   GET /search?q=<title>&year=<yyyy>&kind=<movie|tv|multi>
 *   GET /credits?type=<movie|tv>&id=<tmdbId>   (optional extended lookup)
 */

const TMDB_BASE = 'https://api.themoviedb.org/3';
const ALLOWED_KINDS = new Set(['movie', 'tv', 'multi']);

function buildCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '*';
  const allowlist = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const allowedOrigin = allowlist.length === 0 ? '*' : allowlist.includes(origin) ? origin : allowlist[0];

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  };
}

function jsonResponse(data, status, corsHeaders, cacheSeconds = 3600) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': status === 200 ? `public, max-age=${cacheSeconds}` : 'no-store',
      ...corsHeaders
    }
  });
}

async function fetchTmdb(path, params, env) {
  const url = new URL(`${TMDB_BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }
  const headers = { Accept: 'application/json' };
  if (env.TMDB_READ_TOKEN) {
    headers['Authorization'] = `Bearer ${env.TMDB_READ_TOKEN}`;
  } else if (env.TMDB_API_KEY) {
    url.searchParams.set('api_key', env.TMDB_API_KEY);
  } else {
    throw new Error('Server missing TMDB_READ_TOKEN or TMDB_API_KEY secret.');
  }

  const res = await fetch(url.toString(), { headers });
  if (!res.ok) {
    throw new Error(`TMDB upstream returned ${res.status}`);
  }
  return res.json();
}

export default {
  async fetch(request, env) {
    const cors = buildCorsHeaders(request, env);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== 'GET') {
      return jsonResponse({ error: 'Method not allowed' }, 405, cors);
    }

    const reqUrl = new URL(request.url);
    if (reqUrl.pathname === '/health') {
      return jsonResponse({ ok: true, service: 'watchlist-tmdb-proxy' }, 200, cors, 60);
    }

    if (reqUrl.pathname !== '/search') {
      return jsonResponse({ error: 'Not found' }, 404, cors);
    }

    const q = (reqUrl.searchParams.get('q') || '').trim().slice(0, 120);
    const year = (reqUrl.searchParams.get('year') || '').trim().slice(0, 4);
    const kind = ALLOWED_KINDS.has(reqUrl.searchParams.get('kind'))
      ? reqUrl.searchParams.get('kind')
      : 'multi';

    if (!q) {
      return jsonResponse({ error: 'Missing query parameter q' }, 400, cors);
    }

    try {
      const searchParams = {
        query: q,
        include_adult: 'false',
        language: 'en-US',
        page: '1'
      };
      if (year && /^\d{4}$/.test(year)) {
        if (kind === 'movie') searchParams.primary_release_year = year;
        else if (kind === 'tv') searchParams.first_air_date_year = year;
      }

      const raw = await fetchTmdb(`/search/${kind}`, searchParams, env);
      const candidates = (raw.results || [])
        .filter((r) => r.media_type !== 'person')
        .slice(0, 8)
        .map((r) => {
          const mediaType = kind === 'multi' ? r.media_type || 'movie' : kind;
          return {
            source: 'tmdb',
            sourceId: `${mediaType}:${r.id}`,
            mediaType,
            title: r.title || r.name || '',
            year: (r.release_date || r.first_air_date || '').slice(0, 4),
            poster: r.poster_path ? `https://image.tmdb.org/t/p/w342${r.poster_path}` : '',
            score:
              typeof r.vote_average === 'number' && r.vote_average > 0
                ? Number(r.vote_average.toFixed(1))
                : 0,
            overview: (r.overview || '').slice(0, 260),
            genreIds: Array.isArray(r.genre_ids) ? r.genre_ids.slice(0, 4) : []
          };
        });

      // Optionally enrich the top candidate with runtime/episodes/genre names
      if (candidates.length > 0 && reqUrl.searchParams.get('details') === '1') {
        const top = candidates[0];
        const numericId = top.sourceId.split(':')[1];
        try {
          const det = await fetchTmdb(`/${top.mediaType}/${numericId}`, { language: 'en-US' }, env);
          top.genres = (det.genres || []).map((g) => g.name).slice(0, 3);
          top.runtime = det.runtime
            ? `${det.runtime}m`
            : det.number_of_episodes
              ? `${det.number_of_episodes} ep`
              : '';
        } catch {
          // Keep basic search fields if details call fails
        }
      }

      return jsonResponse({ results: candidates }, 200, cors, 86400);
    } catch (err) {
      return jsonResponse({ error: err.message || 'Lookup failed' }, 502, cors);
    }
  }
};
