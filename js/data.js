// ============================================================================
// Constants, Schema Validation, Parsing & Pure List Helpers (Node & Browser safe)
// ============================================================================

export const CATEGORIES = [
  { id: 'anime', name: 'Anime Series', color: '#db2777' },
  { id: 'animem', name: 'Anime Movies', color: '#7c3aed' },
  { id: 'movies', name: 'Movies', color: '#ca8a04' },
  { id: 'mseries', name: 'Movie Series', color: '#0284c7' },
  { id: 'web', name: 'Web Series', color: '#059669' },
  { id: 'kdrama', name: 'K-Dramas', color: '#ea580c' }
];

export const ALLOWED_CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id));
export const ALLOWED_VIEW_MODES = new Set(['posters', 'list', 'compact']);
export const ALLOWED_POSTER_PREFIXES = ['https://image.tmdb.org/', 'https://cdn.myanimelist.net/'];

export const MAX_TITLE_LENGTH = 160;
export const MAX_YEAR_LENGTH = 20;
export const MAX_OWNER_NAME_LENGTH = 60;
export const MAX_NOTE_LENGTH = 500;
export const MAX_ITEMS_PER_LIST = 1500;
export const PAGE_SIZE = 60;

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const YEAR_RE = /^\d{4}(?:-\d{0,4})?$/;
export const WATCHED_AT_RE = /^\d{4}-\d{2}-\d{2}$/;

export const STORAGE_KEY = 'monish-watchlist-v1';
export const THEME_KEY = 'monish-watchlist-v1-t';
export const MIGRATION_KEY = 'monish-watchlist-to-watch-v2';
export const EDITION_KEY = 'monish-watchlist-edition-20261226-v5';
export const LEGACY_GITHUB_SYNC_KEY = 'monish-watchlist-sync-v1';

export const STREAMING_PLATFORMS = [
  'JioHotstar',
  'Netflix',
  'Prime Video',
  'SonyLIV',
  'Apple TV',
  'MUBI',
  'Lionsgate Play',
  'MGM+ add-on',
  'Movie Sphere+',
  'aha'
];

// Set to your deployed Cloudflare Worker URL (see worker/README.md) to enable
// automatic poster/metadata lookups for Movies, Movie Series, Web Series, and K-Dramas.
export const TMDB_PROXY_URL = '';

// Public Firebase Web App config for Google & Email/Password accounts:
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBy4MNrW0Witi_wfeI5SDFfu6nVj_Do6rk',
  authDomain: 'watchlist-2005.firebaseapp.com',
  projectId: 'watchlist-2005',
  storageBucket: 'watchlist-2005.firebasestorage.app',
  messagingSenderId: '975402615395',
  appId: '1:975402615395:web:49ed3b5de52c0788bc6e56',
  measurementId: 'G-WMLFXLKQJ6'
};

let cachedSeedData = null;

export async function loadSeedData() {
  if (cachedSeedData) return cachedSeedData;
  try {
    const res = await fetch('./data/seed.json');
    if (!res.ok) return {};
    const parsed = await res.json();
    cachedSeedData = parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    cachedSeedData = {};
  }
  return cachedSeedData;
}

export function generateUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function sanitizeTitle(raw) {
  return String(raw || '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, MAX_TITLE_LENGTH);
}

export function sanitizeNote(raw) {
  return String(raw ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, MAX_NOTE_LENGTH);
}

export function sanitizeWatchedAt(raw) {
  const s = String(raw ?? '')
    .trim()
    .slice(0, 24);
  return WATCHED_AT_RE.test(s) ? s : '';
}

export function todayIsoDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function sanitizeYear(raw) {
  const s = String(raw ?? '')
    .trim()
    .slice(0, MAX_YEAR_LENGTH);
  return YEAR_RE.test(s) ? s : '';
}

export function parseRawTitleYear(rawText) {
  const cleaned = String(rawText || '').trim();
  const match = cleaned.match(/^(.*?)(?:\s*\(([^()]+)\))?$/);
  const candidateTitle = match && match[1] ? match[1] : cleaned;
  const candidateYear = match && match[2] ? match[2] : '';
  const validYear = sanitizeYear(candidateYear);
  const title = validYear || !candidateYear ? sanitizeTitle(candidateTitle) : sanitizeTitle(cleaned);
  return { title, year: validYear };
}

export function makeItem(categoryId, rawEntry, isWatched, rank = 0, nextOrder = 1, opts = {}) {
  const rawLine =
    rawEntry && typeof rawEntry === 'object' ? String(rawEntry.line || rawEntry.title || '') : rawEntry;
  const rawNote =
    opts.note !== undefined ? opts.note : rawEntry && typeof rawEntry === 'object' ? rawEntry.note : '';
  const { title, year } = parseRawTitleYear(rawLine);
  const watched = isWatched ? 1 : 0;
  const watchedAt = watched
    ? opts.watchedAt !== undefined
      ? sanitizeWatchedAt(opts.watchedAt)
      : todayIsoDate()
    : '';
  return {
    id: generateUuid(),
    c: categoryId,
    t: title,
    y: year,
    d: watched,
    r: 0,
    o: nextOrder,
    k: rank || 0,
    u: 0,
    note: sanitizeNote(rawNote),
    watchedAt,
    deleted: false
  };
}

export function parseItemNote(rawNote) {
  const clean = sanitizeNote(rawNote);
  if (!clean) {
    return { platforms: [], unconfirmed: false, detail: '', isCustomOnly: false };
  }
  const match = clean.match(/^Watch on:\s*(.+)$/i);
  if (!match) {
    return { platforms: [], unconfirmed: false, detail: clean, isCustomOnly: true };
  }
  const body = match[1].trim();
  const sepIdx = body.indexOf('·');
  const platPartRaw = (sepIdx >= 0 ? body.slice(0, sepIdx) : body).trim();
  const detail = sepIdx >= 0 ? body.slice(sepIdx + 1).trim() : '';
  const unconfirmed = /\(confirm in app\)/i.test(platPartRaw);
  const platClean = platPartRaw.replace(/\(confirm in app\)/gi, '').trim();
  const platforms = platClean
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  return { platforms, unconfirmed, detail, isCustomOnly: false };
}

export function sanitizeMeta(rawMeta) {
  if (!rawMeta || typeof rawMeta !== 'object') return null;
  const posterRaw = typeof rawMeta.poster === 'string' ? rawMeta.poster.trim().slice(0, 240) : '';
  const poster = ALLOWED_POSTER_PREFIXES.some((p) => posterRaw.startsWith(p)) ? posterRaw : '';
  const source = rawMeta.source === 'jikan' || rawMeta.source === 'tmdb' ? rawMeta.source : '';
  const sourceId = typeof rawMeta.sourceId === 'string' ? rawMeta.sourceId.trim().slice(0, 32) : '';
  const runtime = typeof rawMeta.runtime === 'string' ? sanitizeTitle(rawMeta.runtime).slice(0, 20) : '';
  const overview = typeof rawMeta.overview === 'string' ? sanitizeTitle(rawMeta.overview).slice(0, 260) : '';
  const scoreNum = Number(rawMeta.score);
  const score = Number.isFinite(scoreNum) && scoreNum > 0 && scoreNum <= 10 ? Number(scoreNum.toFixed(1)) : 0;
  const genres = Array.isArray(rawMeta.genres)
    ? rawMeta.genres
        .map((g) => sanitizeTitle(g).slice(0, 24))
        .filter(Boolean)
        .slice(0, 3)
    : [];
  const fetchedAtNum = Number(rawMeta.fetchedAt);
  const fetchedAt = Number.isFinite(fetchedAtNum) && fetchedAtNum > 0 ? fetchedAtNum : 0;
  const failed = Boolean(rawMeta.failed);

  if (!source && !poster && !failed) return null;
  return { source, sourceId, poster, genres, runtime, score, overview, fetchedAt, failed };
}

export function validateAndSanitizeItem(raw, seenIds, fallbackOrder = 1) {
  if (!raw || typeof raw !== 'object') return { item: null, repaired: false };
  const category = String(raw.c || '').trim();
  const title = sanitizeTitle(raw.t);
  if (!ALLOWED_CATEGORY_IDS.has(category) || !title) {
    return { item: null, repaired: false };
  }

  let repaired = false;
  let id = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (!UUID_RE.test(id) || seenIds.has(id)) {
    id = generateUuid();
    repaired = true;
  }
  seenIds.add(id);

  const rawYear = String(raw.y ?? '').trim();
  const year = sanitizeYear(rawYear);
  if (rawYear && !year) repaired = true;

  const watched = raw.d === 1 || raw.d === true || raw.d === '1' ? 1 : 0;
  const rawRating = Number.parseInt(raw.r, 10);
  let rating = Number.isFinite(rawRating) ? Math.min(5, Math.max(0, rawRating)) : 0;
  if (!watched) rating = 0;

  const rankNum = Number.parseInt(raw.k, 10);
  const rank = Number.isFinite(rankNum) && rankNum > 0 ? Math.min(10000, rankNum) : 0;

  const orderNum = Number(raw.o);
  const order = Number.isFinite(orderNum) && orderNum >= 0 ? orderNum : fallbackOrder;

  const updatedNum = Number(raw.u);
  const updated = Number.isFinite(updatedNum) && updatedNum >= 0 ? updatedNum : 0;

  const cleanMeta = sanitizeMeta(raw.meta);
  const note = sanitizeNote(raw.note);
  const watchedAt = watched ? sanitizeWatchedAt(raw.watchedAt) : '';
  const sanitized = {
    id,
    c: category,
    t: title,
    y: year,
    d: watched,
    r: rating,
    o: order,
    k: rank,
    u: updated,
    note,
    watchedAt,
    deleted: Boolean(raw.deleted)
  };
  if (cleanMeta) sanitized.meta = cleanMeta;

  return { item: sanitized, repaired };
}

export function validateAndSanitizePayload(rawPayload) {
  if (!rawPayload || typeof rawPayload !== 'object' || !Array.isArray(rawPayload.items)) {
    return {
      valid: false,
      items: [],
      skippedCount: 0,
      repairedCount: 0,
      ownerName: '',
      updatedAt: '',
      view: 0,
      tab: 'all',
      sort: 'o',
      viewMode: 'list'
    };
  }

  const seenIds = new Set();
  const items = [];
  let skippedCount = 0;
  let repairedCount = 0;
  const slice = rawPayload.items.slice(0, MAX_ITEMS_PER_LIST);
  if (rawPayload.items.length > MAX_ITEMS_PER_LIST) {
    skippedCount += rawPayload.items.length - MAX_ITEMS_PER_LIST;
  }

  slice.forEach((raw, idx) => {
    const { item, repaired } = validateAndSanitizeItem(raw, seenIds, idx + 1);
    if (!item) {
      skippedCount++;
      return;
    }
    if (repaired) repairedCount++;
    items.push(item);
  });

  const ownerName = sanitizeTitle(rawPayload.ownerName || '').slice(0, MAX_OWNER_NAME_LENGTH);
  const updatedAt =
    typeof rawPayload.updatedAt === 'string' && rawPayload.updatedAt.length <= 40 ? rawPayload.updatedAt : '';
  const view = rawPayload.view === 1 ? 1 : 0;
  const tab = rawPayload.tab === 'all' || ALLOWED_CATEGORY_IDS.has(rawPayload.tab) ? rawPayload.tab : 'all';
  const allowedSorts = new Set(['o', 'y-desc', 'y-asc', 't-asc', 't-desc', 'r-desc']);
  const sort = allowedSorts.has(rawPayload.sort) ? rawPayload.sort : 'o';
  const viewMode = ALLOWED_VIEW_MODES.has(rawPayload.viewMode) ? rawPayload.viewMode : 'list';

  return { valid: true, items, skippedCount, repairedCount, ownerName, updatedAt, view, tab, sort, viewMode };
}

export function getCategoryName(catId) {
  const cat = CATEGORIES.find((c) => c.id === catId);
  return cat ? cat.name : 'All';
}

export function formatPossessiveName(name) {
  const clean = (name || '').trim();
  if (!clean || /^my$/i.test(clean)) return 'My';
  return /s$/i.test(clean) ? `${clean}’` : `${clean}’s`;
}

export function normalizeTitleForCompare(title) {
  return String(title || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function hasPriorityPlatform(item, platform = 'jiohotstar') {
  if (!item || !item.note) return false;
  return parseItemNote(item.note).platforms.some((p) => p.toLowerCase() === platform);
}

export function sortByCuratedOrder(a, b) {
  if (a.k && b.k && a.k !== b.k) return a.k - b.k;
  if (a.k && !b.k) return -1;
  if (b.k && !a.k) return 1;
  const aHot = hasPriorityPlatform(a);
  const bHot = hasPriorityPlatform(b);
  if (aHot !== bHot) return aHot ? -1 : 1;
  return (a.o || 0) - (b.o || 0);
}

export function compareByYear(a, b, desc = true) {
  const ay = Number.parseInt(a.y, 10);
  const by = Number.parseInt(b.y, 10);
  const hasA = Number.isFinite(ay) && ay > 0;
  const hasB = Number.isFinite(by) && by > 0;
  if (!hasA && !hasB) return sortByCuratedOrder(a, b);
  if (!hasA) return 1;
  if (!hasB) return -1;
  if (ay !== by) return desc ? by - ay : ay - by;
  return sortByCuratedOrder(a, b);
}

export function filterAndSortItems(
  activeItems,
  { tab = 'all', view = 0, query = '', sort = 'o', platform = '' } = {}
) {
  const q = String(query || '')
    .trim()
    .toLowerCase();
  const pf = String(platform || '')
    .trim()
    .toLowerCase();
  let list = activeItems.filter((i) => !i.deleted && (tab === 'all' || i.c === tab) && i.d === view);
  if (pf) {
    list = list.filter((i) => {
      const parsed = parseItemNote(i.note);
      return parsed.platforms.some((p) => p.toLowerCase().includes(pf));
    });
  }
  if (q) {
    list = list.filter(
      (i) =>
        i.t.toLowerCase().includes(q) ||
        (i.y && i.y.toLowerCase().includes(q)) ||
        (i.note && i.note.toLowerCase().includes(q))
    );
  }
  return list.sort((a, b) => {
    if (sort === 'y-desc') return compareByYear(a, b, true);
    if (sort === 'y-asc') return compareByYear(a, b, false);
    if (sort === 't-asc') return a.t.localeCompare(b.t);
    if (sort === 't-desc') return b.t.localeCompare(a.t);
    if (sort === 'r-desc') return (b.r || 0) - (a.r || 0);
    return sortByCuratedOrder(a, b);
  });
}

function pickLatestMeta(localMeta, remoteMeta) {
  if (!localMeta && !remoteMeta) return null;
  if (!localMeta) return remoteMeta;
  if (!remoteMeta) return localMeta;
  const localTs = Number(localMeta.fetchedAt) || 0;
  const remoteTs = Number(remoteMeta.fetchedAt) || 0;
  return localTs >= remoteTs ? localMeta : remoteMeta;
}

export function mergeItem(localItem, remoteItem) {
  if (!localItem) return { ...remoteItem };
  if (!remoteItem) return { ...localItem };
  const localU = Number(localItem.u) || 0;
  const remoteU = Number(remoteItem.u) || 0;
  let winner;
  if (localU > remoteU) winner = { ...localItem };
  else if (remoteU > localU) winner = { ...remoteItem };
  else if (remoteItem.deleted && !localItem.deleted) winner = { ...remoteItem };
  else winner = { ...remoteItem };

  // Keep user edit winner intact while merging cached metadata independently
  const latestMeta = pickLatestMeta(localItem.meta, remoteItem.meta);
  if (latestMeta) winner.meta = latestMeta;
  else delete winner.meta;
  return winner;
}

export function mapFirebaseError(err) {
  const code = (err && err.code) || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute and try again.';
    case 'auth/network-request-failed':
      return 'Network connection error. Please check your internet and try again.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Redirecting…';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return '';
    case 'auth/unauthorized-domain':
      return 'This website domain is not authorised for sign-in in Firebase.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is currently disabled in Firebase.';
    case 'auth/requires-recent-login':
      return 'For your security, please verify your recent sign-in before deleting your account.';
    case 'permission-denied':
      return 'You do not have permission to access this cloud watchlist.';
    case 'unavailable':
      return 'Cloud service is temporarily unavailable. Your changes remain saved locally.';
    default:
      return 'Something went wrong. Please try again.';
  }
}
