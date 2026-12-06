// ============================================================================
// Monish’s Watchlist — Clean, Simple & Fast (10/10 Sync Edition)
// ============================================================================

const CATEGORIES = [
  { id: 'anime', name: 'Anime Series', color: '#f472b6' },
  { id: 'animem', name: 'Anime Movies', color: '#a78bfa' },
  { id: 'movies', name: 'Movies', color: '#e0b33a' },
  { id: 'mseries', name: 'Movie Series', color: '#38bdf8' },
  { id: 'web', name: 'Web Series', color: '#34d399' },
  { id: 'kdrama', name: 'K-Dramas', color: '#fb923c' }
];

const SEED_DATA = {
  anime: {
    w: `One Piece (1999)
Hunter x Hunter (2011)
Hajime no Ippo (2000)
Naruto (2002)
Fullmetal Alchemist: Brotherhood (2009)
Death Note (2006)
Kuroko’s Basketball (2012)
Attack on Titan (2013)
Your Lie in April (2014)
Haikyuu!! (2014)
Black Clover (2017)
Demon Slayer: Kimetsu no Yaiba (2019)
Jujutsu Kaisen (2020)
Blue Lock (2022)
Solo Leveling (2024)`,
    t: `Frieren: Beyond Journey's End (2023)
Steins;Gate (2011)
Monster (2004)
Code Geass (2006)
Vinland Saga (2019)
Cowboy Bebop (1998)
Mob Psycho 100 (2016)
Clannad + Clannad: After Story (2007)
Kaguya-sama: Love Is War (2019)
Neon Genesis Evangelion (1995)
March Comes in Like a Lion (2016)
The Apothecary Diaries (2023)
Violet Evergarden (2018)
Dr. Stone (2019)
Run with the Wind (2018)`
  },
  animem: {
    w: ``,
    t: `Spirited Away (2001)
Your Name (2016)
Princess Mononoke (1997)
Grave of the Fireflies (1988)
A Silent Voice (2016)
Howl's Moving Castle (2004)
Akira (1988)
Perfect Blue (1997)
Ghost in the Shell (1995)
Wolf Children (2012)`
  },
  movies: {
    w: `The Shawshank Redemption (1994)
Forrest Gump (1994)
Inception (2010)
Interstellar (2014)
Parasite (2019)
Se7en (1995)
Oppenheimer (2023)
The Social Network (2010)
Titanic (1997)`,
    t: `Fight Club (1999)
City of God (2002)
Saving Private Ryan (1998)
The Departed (2006)
Whiplash (2014)
The Prestige (2006)
Gladiator (2000)
Life Is Beautiful (1997)
The Pianist (2002)
Memento (2000)
Eternal Sunshine of the Spotless Mind (2004)
Inglourious Basterds (2009)
Django Unchained (2012)
American History X (1998)
The Green Mile (1999)
WALL-E (2008)
Good Will Hunting (1997)
Oldboy (2003)
The Usual Suspects (1995)
3 Idiots (2009)
Mulholland Drive (2001)
The Lives of Others (2006)
No Country for Old Men (2007)
There Will Be Blood (2007)
Coco (2017)
Memories of Murder (2003)
Pan's Labyrinth (2006)
Prisoners (2013)
Shutter Island (2010)
Heat (1995)
Moonlight (2016)
Mad Max: Fury Road (2015)
The Truman Show (1998)
Her (2013)
Arrival (2016)
In the Mood for Love (2000)
One Battle After Another (2025)
Sinners (2025)
Get Out (2017)
1917 (2019)
Children of Men (2006)
Zodiac (2007)
Blade Runner 2049 (2017)
La La Land (2016)
Everything Everywhere All at Once (2022)
Joker (2019)
Requiem for a Dream (2000)
American Beauty (1999)
Braveheart (1995)
Taare Zameen Par (2007)
Dangal (2016)
A Separation (2011)
Downfall (2004)
The Hunt (2012)
Incendies (2010)
Capernaum (2018)
Portrait of a Lady on Fire (2019)
Yi Yi (2000)
Burning (2018)
Shoplifters (2018)
Lost in Translation (2003)
The Handmaiden (2016)
Black Swan (2010)
Let the Right One In (2008)
Ex Machina (2014)
Nightcrawler (2014)
Gone Girl (2014)
The Wolf of Wall Street (2013)
Up (2009)
Amélie (2001)
Past Lives (2023)
Anatomy of a Fall (2023)
The Father (2020)
The Zone of Interest (2023)
Roma (2018)
Train to Busan (2016)
The Big Short (2015)
The Hurt Locker (2008)
Another Round (2020)
Gravity (2013)
Fargo (1996)
Trainspotting (1996)
Casino (1995)
L.A. Confidential (1997)
Snatch (2000)
The Sixth Sense (1999)
Catch Me If You Can (2002)
A Beautiful Mind (2001)
Top Gun: Maverick (2022)
Godzilla Minus One (2023)
Ford v Ferrari (2019)
Hacksaw Ridge (2016)
The Grand Budapest Hotel (2014)
Spotlight (2015)
Three Billboards Outside Ebbing, Missouri (2017)
Finding Nemo (2003)
Inside Out (2015)
12th Fail (2023)
Project Hail Mary (2026)
Sentimental Value (2025)`
  },
  mseries: {
    w: `The Lord of the Rings Trilogy (2001-2003)
The Dark Knight Trilogy (2005-2012)
The Matrix (1999-2021)
Star Wars: Original Trilogy (1977-1983)
Harry Potter (2001-2011)
Marvel Cinematic Universe: Infinity Saga (2008-2019)
Mission: Impossible (1996-2025)
John Wick (2014-2023)
Jurassic Park (1993-2025)
Back to the Future Trilogy (1985-1990)
Indiana Jones (1981-2023)
Baahubali (2015-2017)`,
    t: `Toy Story (1995-2026)
Spider-Man: Spider-Verse (2018-2023)
Dune (2021-2024)
The Before Trilogy (1995-2013)
Kill Bill (2003-2004)
The Bourne Series (2002-2016)
James Bond: Daniel Craig Era (2006-2021)
Planet of the Apes Reboot Trilogy (2011-2017)
How to Train Your Dragon (2010-2019)
Infernal Affairs Trilogy (2002-2003)`
  },
  web: {
    w: `Breaking Bad (2008-2013)
Game of Thrones (2011-2019)
Chernobyl (2019)
Stranger Things (2016-2025)
Money Heist (2017-2021)`,
    t: `Band of Brothers (2001)
Fleabag (2016-2019)
The Wire (2002-2008)
Dark (2017-2020)
Better Call Saul (2015-2022)
Arcane (2021-2024)
The Sopranos (1999-2007)
Shogun (2024-)
Succession (2018-2023)
Black Mirror (2011-)`
  },
  kdrama: {
    w: ``,
    t: `Reply 1988 (2015)
Crash Landing on You (2019)
My Mister (2018)
When Life Gives You Tangerines (2025)
Signal (2016)
Goblin (2016)
Move to Heaven (2021)
Stranger (Secret Forest) (2017)
The Glory (2022-2023)
Hospital Playlist (2020-2021)`
  }
};

const STORAGE_KEY = 'monish-watchlist-v1';
const THEME_KEY = 'monish-watchlist-v1-t';
const MIGRATION_KEY = 'monish-watchlist-to-watch-v2';
const SYNC_KEY = 'monish-watchlist-sync-v1';
const GITHUB_API_BASE = 'https://api.github.com';

// Firebase Web App config for multi-user Google & Email/Password accounts:
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBy4MNrW0Witi_wfeI5SDFfu6nVj_Do6rk",
  authDomain: "watchlist-2005.firebaseapp.com",
  projectId: "watchlist-2005",
  storageBucket: "watchlist-2005.firebasestorage.app",
  messagingSenderId: "975402615395",
  appId: "1:975402615395:web:49ed3b5de52c0788bc6e56",
  measurementId: "G-WMLFXLKQJ6"
};

let state = {
  items: [],
  view: 0,       // 0: To Watch, 1: Already Watched
  tab: 'all',    // Active category id ('all' or specific category)
  sort: 'o',     // Sort option
  updatedAt: '', // ISO timestamp of last item change
  ownerName: ''  // Custom display name for signed-in user
};

let fbAuth = null;
let fbDb = null;
let currentUser = null;
let authMode = 'login'; // 'login' | 'signup'

let cloudSync = {
  status: 'idle', // 'idle' | 'syncing' | 'synced' | 'error'
  lastSyncedAt: '',
  error: '',
  saveTimer: null,
  pendingSave: false,
  unsubscribeSnapshot: null
};

let syncConfig = {
  token: '',
  owner: 'monishdewangan',
  repo: 'watchlist',
  branch: 'sync',
  path: 'data.json',
  lastSha: '',
  lastSyncedAt: '',
  dirty: false
};

let syncRuntime = {
  status: 'idle', // 'idle' | 'syncing' | 'synced' | 'error'
  error: '',
  inFlight: false,
  queuedPush: false,
  pushTimer: null,
  lastCheckAt: 0
};

let itemCounter = 0;
let toastTimer = null;

// ============================================================================
// Helpers: Item Factory, UTF-8 Base64, Escaping, Toast
// ============================================================================

function makeItem(categoryId, rawText, isWatched, rank = 0) {
  const match = rawText.match(/^(.*?)(?:\s*\((.*?)\))?$/);
  const title = match && match[1] ? match[1].trim() : rawText.trim();
  const year = match && match[2] ? match[2].trim() : '';
  return {
    id: 'i' + (itemCounter++),
    c: categoryId,
    t: title,
    y: year,
    d: isWatched ? 1 : 0,
    r: 0,
    o: itemCounter,
    k: rank || 0,
    u: 0
  };
}

function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64Utf8(b64) {
  const bin = atob(String(b64 || '').replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function esc(str) {
  return String(str || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function getCategoryColor(catId) {
  const cat = CATEGORIES.find(c => c.id === catId);
  return cat ? cat.color : '#818cf8';
}

function getCategoryName(catId) {
  const cat = CATEGORIES.find(c => c.id === catId);
  return cat ? cat.name : 'All';
}

let lastDeleted = null;

function showToast(msg, onUndo = null) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.innerHTML = '';
  const span = document.createElement('span');
  span.textContent = msg;
  el.appendChild(span);

  if (typeof onUndo === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-undo';
    btn.textContent = 'Undo';
    btn.onclick = () => {
      el.classList.remove('show');
      onUndo();
    };
    el.appendChild(btn);
  }

  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), onUndo ? 4500 : 2600);
}

// ============================================================================
// Persistence: Local Storage + Seed + Migration
// ============================================================================

function getOwnerDisplayName() {
  if (currentUser) {
    if (state.ownerName && state.ownerName.trim()) return state.ownerName.trim();
    if (currentUser.displayName && currentUser.displayName.trim()) return currentUser.displayName.trim();
    if (currentUser.email) return currentUser.email.split('@')[0];
    return 'My';
  }
  return 'Monish';
}

function updateAppBranding() {
  const name = getOwnerDisplayName();
  const heading = document.getElementById('appHeading');
  if (heading) {
    heading.innerHTML = `${esc(name)}’s <span>Watchlist</span>`;
  }
  document.title = `${name}’s Watchlist`;
}

function activeStorageKey() {
  return currentUser ? `monish-watchlist-cloud-${currentUser.uid}` : STORAGE_KEY;
}

function seedStarterToWatch() {
  state.items = [];
  itemCounter = 0;
  CATEGORIES.forEach(cat => {
    const data = SEED_DATA[cat.id];
    if (!data || !data.t) return;
    data.t.split('\n').filter(Boolean).forEach((line, idx) => {
      state.items.push(makeItem(cat.id, line, 0, idx + 1));
    });
  });
}

function seed() {
  state.items = [];
  itemCounter = 0;
  CATEGORIES.forEach(cat => {
    const data = SEED_DATA[cat.id];
    if (!data) return;
    if (data.w) {
      data.w.split('\n').filter(Boolean).forEach(line => {
        state.items.push(makeItem(cat.id, line, 1));
      });
    }
    if (data.t) {
      data.t.split('\n').filter(Boolean).forEach((line, idx) => {
        state.items.push(makeItem(cat.id, line, 0, idx + 1));
      });
    }
  });
}

function save(markDirty = true) {
  if (markDirty) {
    state.updatedAt = new Date().toISOString();
    if (!currentUser) {
      syncConfig.dirty = true;
      saveSyncConfig();
    }
  }
  try {
    localStorage.setItem(activeStorageKey(), JSON.stringify(state));
  } catch (e) {}

  if (markDirty) {
    if (currentUser && fbDb) {
      scheduleFirestoreSave();
    } else if (syncConfig.token) {
      scheduleCloudPush();
    }
  }
}

function load(storageKey = STORAGE_KEY, allowSeed = true) {
  try {
    const raw = localStorage.getItem(storageKey);
    const hasMigrated = localStorage.getItem(MIGRATION_KEY);

    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items)) {
        state = parsed;
        if (!state.tab) state.tab = 'all';
        if (!state.sort) state.sort = 'o';
        itemCounter = state.items.length + 1000;

        // Auto-migrate guest storage: replace to-watch list with new ranked list while keeping watched
        if (storageKey === STORAGE_KEY && !hasMigrated) {
          const watchedItems = state.items.filter(i => i.d === 1);
          const newToWatchItems = [];
          CATEGORIES.forEach(cat => {
            const data = SEED_DATA[cat.id];
            if (!data || !data.t) return;
            data.t.split('\n').filter(Boolean).forEach((line, idx) => {
              newToWatchItems.push(makeItem(cat.id, line, 0, idx + 1));
            });
          });

          state.items = [...watchedItems, ...newToWatchItems];
          save(false);
          localStorage.setItem(MIGRATION_KEY, 'true');
        }
        return true;
      }
    }
  } catch (e) {}

  if (!allowSeed) return false;
  seed();
  save(false);
  try {
    localStorage.setItem(MIGRATION_KEY, 'true');
  } catch (e) {}
  return true;
}

function loadSyncConfig() {
  try {
    const raw = localStorage.getItem(SYNC_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      syncConfig = { ...syncConfig, ...parsed };
    }
  } catch (e) {}
}

function saveSyncConfig() {
  try {
    localStorage.setItem(SYNC_KEY, JSON.stringify(syncConfig));
  } catch (e) {}
}

// ============================================================================
// GitHub Cloud Sync Engine (Contents API + Auto-Branch + Conflict Merge)
// ============================================================================

async function ghFetch(endpoint, options = {}) {
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${syncConfig.token}`
  };
  if (options.body) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${GITHUB_API_BASE}${endpoint}`, {
    method: options.method || 'GET',
    headers,
    body: options.body,
    cache: 'no-store',
    keepalive: Boolean(options.keepalive)
  });

  let data = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch (e) { data = { message: text }; }
  }

  if (!res.ok) {
    const err = new Error((data && data.message) || `GitHub API error (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function encodeRepoPath(filePath) {
  return String(filePath || 'data.json')
    .split('/')
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('/');
}

async function ensureSyncBranch() {
  const { owner, repo, branch } = syncConfig;
  const refEndpoint = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(branch)}`;
  try {
    await ghFetch(refEndpoint);
    return;
  } catch (err) {
    if (err.status !== 404) throw err;
  }

  // Create the dedicated data branch from the repo's default branch
  const repoInfo = await ghFetch(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`);
  const defaultBranch = (repoInfo && repoInfo.default_branch) || 'main';
  const baseRef = await ghFetch(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/${encodeURIComponent(defaultBranch)}`);
  const baseSha = baseRef && baseRef.object && baseRef.object.sha;
  if (!baseSha) throw new Error(`Could not resolve base branch '${defaultBranch}'.`);

  await ghFetch(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/refs`, {
    method: 'POST',
    body: JSON.stringify({
      ref: `refs/heads/${branch}`,
      sha: baseSha
    })
  });
}

async function fetchCloudFile() {
  const { owner, repo, branch, path } = syncConfig;
  const encodedPath = encodeRepoPath(path);
  try {
    const file = await ghFetch(
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}&_=${Date.now()}`
    );
    const decoded = fromBase64Utf8(file.content);
    const payload = JSON.parse(decoded);
    if (!payload || !Array.isArray(payload.items)) {
      throw new Error('Remote data.json is invalid.');
    }
    return { exists: true, sha: file.sha, payload };
  } catch (err) {
    if (err.status === 404) {
      return { exists: false, sha: '', payload: null };
    }
    throw err;
  }
}

function itemMergeKey(item) {
  return `${item.c || ''}::${String(item.t || '').toLowerCase().trim()}`;
}

function mergeItemLists(localItems, remoteItems, preferRemote) {
  const map = new Map();

  remoteItems.forEach(item => {
    map.set(itemMergeKey(item), { ...item });
  });

  localItems.forEach(localItem => {
    const key = itemMergeKey(localItem);
    const remoteItem = map.get(key);
    if (!remoteItem) {
      map.set(key, { ...localItem });
      return;
    }

    const localTime = Number(localItem.u) || 0;
    const remoteTime = Number(remoteItem.u) || 0;
    if (localTime > remoteTime || (localTime === remoteTime && !preferRemote)) {
      map.set(key, { ...remoteItem, ...localItem });
    }
  });

  return Array.from(map.values());
}

async function pushPayloadToCloud(sha, useKeepalive = false) {
  const { owner, repo, branch, path } = syncConfig;
  const encodedPath = encodeRepoPath(path);
  const payload = {
    version: 2,
    updatedAt: state.updatedAt || new Date().toISOString(),
    items: state.items
  };
  const bodyObj = {
    message: `Sync watchlist (${payload.items.length} titles)`,
    content: toBase64Utf8(JSON.stringify(payload, null, 2)),
    branch
  };
  if (sha) bodyObj.sha = sha;

  const jsonBody = JSON.stringify(bodyObj);
  const allowKeepalive = useKeepalive && jsonBody.length < 60000;

  const res = await ghFetch(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`,
    {
      method: 'PUT',
      body: jsonBody,
      keepalive: allowKeepalive
    }
  );
  return (res && res.content && res.content.sha) || '';
}

async function syncWithGitHub(mode = 'auto', { silent = false, keepalive = false } = {}) {
  if (!syncConfig.token) return false;
  if (syncRuntime.inFlight) {
    if (mode === 'push' || mode === 'auto') syncRuntime.queuedPush = true;
    return false;
  }

  syncRuntime.inFlight = true;
  syncRuntime.status = 'syncing';
  syncRuntime.error = '';
  updateSyncUI();

  try {
    await ensureSyncBranch();
    const remote = await fetchCloudFile();
    syncRuntime.lastCheckAt = Date.now();

    if (mode === 'pull') {
      if (!remote.exists) {
        throw new Error(`No ${syncConfig.path} found on branch '${syncConfig.branch}' yet.`);
      }
      state.items = remote.payload.items;
      state.updatedAt = remote.payload.updatedAt || new Date().toISOString();
      syncConfig.lastSha = remote.sha;
      syncConfig.lastSyncedAt = new Date().toISOString();
      syncConfig.dirty = false;
      itemCounter = state.items.length + 1000;
      save(false);
      saveSyncConfig();
      render();
      syncRuntime.status = 'synced';
      if (!silent) showToast('⬇️ Pulled latest watchlist from GitHub');
      return true;
    }

    // Decide whether to pull remote, merge, or push local
    const hasRemoteChanged = remote.exists &&
      remote.sha !== syncConfig.lastSha &&
      remote.payload.updatedAt &&
      (!syncConfig.lastSyncedAt || remote.payload.updatedAt > syncConfig.lastSyncedAt);

    if (!remote.exists) {
      // First-time setup: upload current local list to create data.json
      if (!state.updatedAt) state.updatedAt = new Date().toISOString();
      const newSha = await pushPayloadToCloud('', keepalive);
      syncConfig.lastSha = newSha;
      syncConfig.lastSyncedAt = new Date().toISOString();
      syncConfig.dirty = false;
      save(false);
      saveSyncConfig();
      syncRuntime.status = 'synced';
      if (!silent) showToast('☁️ Watchlist saved to GitHub!');
      return true;
    }

    if (mode === 'auto' && !syncConfig.dirty) {
      // No local unsynced edits: safely adopt remote if newer or changed
      if (remote.sha !== syncConfig.lastSha) {
        state.items = remote.payload.items;
        state.updatedAt = remote.payload.updatedAt || state.updatedAt;
        syncConfig.lastSha = remote.sha;
        syncConfig.lastSyncedAt = new Date().toISOString();
        itemCounter = state.items.length + 1000;
        save(false);
        saveSyncConfig();
        render();
        if (!silent) showToast('☁️ Updated from GitHub');
      } else {
        syncConfig.lastSyncedAt = new Date().toISOString();
        saveSyncConfig();
      }
      syncRuntime.status = 'synced';
      return true;
    }

    // Local has edits (or explicit push): merge if remote also changed since last sync
    if (hasRemoteChanged && mode !== 'force-push') {
      state.items = mergeItemLists(state.items, remote.payload.items, false);
      state.updatedAt = new Date().toISOString();
      itemCounter = state.items.length + 1000;
      save(false);
      render();
    }

    try {
      const newSha = await pushPayloadToCloud(remote.sha, keepalive);
      syncConfig.lastSha = newSha;
    } catch (putErr) {
      if (putErr.status === 409) {
        // Retry once with freshest SHA + merge
        const latest = await fetchCloudFile();
        if (latest.exists) {
          state.items = mergeItemLists(state.items, latest.payload.items, false);
          state.updatedAt = new Date().toISOString();
          save(false);
          render();
        }
        const retrySha = await pushPayloadToCloud(latest.sha || '', keepalive);
        syncConfig.lastSha = retrySha;
      } else {
        throw putErr;
      }
    }

    syncConfig.lastSyncedAt = new Date().toISOString();
    syncConfig.dirty = false;
    saveSyncConfig();
    syncRuntime.status = 'synced';
    if (!silent) showToast('☁️ Synced with GitHub');
    return true;
  } catch (err) {
    syncRuntime.status = 'error';
    syncRuntime.error = err.message || 'Sync failed';
    if (!silent) showToast('⚠️ Sync failed: ' + syncRuntime.error);
    return false;
  } finally {
    syncRuntime.inFlight = false;
    updateSyncUI();
    if (syncRuntime.queuedPush) {
      syncRuntime.queuedPush = false;
      scheduleCloudPush(300);
    }
  }
}

function scheduleCloudPush(delayMs = 800) {
  if (!syncConfig.token) return;
  clearTimeout(syncRuntime.pushTimer);
  syncRuntime.pushTimer = setTimeout(() => {
    if (navigator.onLine === false) {
      syncRuntime.status = 'error';
      syncRuntime.error = 'Offline — changes saved locally and will sync when online.';
      updateSyncUI();
      return;
    }
    syncWithGitHub('push', { silent: true });
  }, delayMs);
}

function updateSyncUI() {
  const backupBtn = document.getElementById('backupGithubSyncBtn');
  const badge = document.getElementById('syncStateBadge');
  const timeEl = document.getElementById('syncLastTime');
  const errEl = document.getElementById('syncErrorMsg');
  const manualRow = document.getElementById('syncManualRow');
  const footerRow = document.getElementById('syncFooterRow');
  const historyLink = document.getElementById('syncHistoryLink');
  const connectBtn = document.getElementById('syncConnectBtn');

  if (!syncConfig.token) {
    if (backupBtn) backupBtn.textContent = '☁️ GitHub Repo Sync';
    if (badge) {
      badge.textContent = 'Not Connected';
      badge.className = 'sync-badge';
    }
    if (timeEl) timeEl.textContent = '';
    if (errEl) errEl.style.display = 'none';
    if (manualRow) manualRow.style.display = 'none';
    if (footerRow) footerRow.style.display = 'none';
    if (connectBtn) connectBtn.textContent = '☁️ Connect & Sync Now';
    return;
  }

  if (backupBtn) backupBtn.textContent = '☁️ GitHub Repo Sync (Connected)';
  if (manualRow) manualRow.style.display = 'grid';
  if (footerRow) footerRow.style.display = 'flex';
  if (connectBtn) connectBtn.textContent = '🔄 Save Settings & Sync';
  if (historyLink) {
    historyLink.href = `https://github.com/${encodeURIComponent(syncConfig.owner)}/${encodeURIComponent(syncConfig.repo)}/commits/${encodeURIComponent(syncConfig.branch)}`;
  }

  if (syncRuntime.status === 'syncing') {
    if (badge) {
      badge.textContent = 'Syncing with GitHub…';
      badge.className = 'sync-badge';
    }
  } else if (syncRuntime.status === 'error') {
    if (badge) {
      badge.textContent = 'Sync Error';
      badge.className = 'sync-badge err';
    }
  } else {
    if (badge) {
      badge.textContent = `Connected · ${syncConfig.owner}/${syncConfig.repo} (${syncConfig.branch})`;
      badge.className = 'sync-badge ok';
    }
  }

  if (timeEl) {
    if (syncConfig.lastSyncedAt) {
      const dt = new Date(syncConfig.lastSyncedAt);
      timeEl.textContent = 'Last synced ' + dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      timeEl.textContent = '';
    }
  }

  if (errEl) {
    if (syncRuntime.error) {
      errEl.textContent = syncRuntime.error;
      errEl.style.display = 'block';
    } else {
      errEl.style.display = 'none';
    }
  }
}

// ============================================================================
// Sync Modal Handlers
// ============================================================================

function openSync() {
  document.getElementById('syncTokenInput').value = syncConfig.token || '';
  document.getElementById('syncOwnerInput').value = syncConfig.owner || 'monishdewangan';
  document.getElementById('syncRepoInput').value = syncConfig.repo || 'watchlist';
  document.getElementById('syncBranchInput').value = syncConfig.branch || 'sync';
  document.getElementById('syncPathInput').value = syncConfig.path || 'data.json';
  updateSyncUI();

  const dlg = document.getElementById('syncDialog');
  if (dlg && dlg.showModal) dlg.showModal();
}

function closeSync() {
  const dlg = document.getElementById('syncDialog');
  if (dlg && dlg.close) dlg.close();
}

function toggleTokenVisibility() {
  const input = document.getElementById('syncTokenInput');
  if (input) input.type = input.type === 'password' ? 'text' : 'password';
}

async function connectAndSync() {
  const token = document.getElementById('syncTokenInput').value.trim();
  const owner = document.getElementById('syncOwnerInput').value.trim() || 'monishdewangan';
  const repo = document.getElementById('syncRepoInput').value.trim() || 'watchlist';
  const branch = document.getElementById('syncBranchInput').value.trim() || 'sync';
  const path = document.getElementById('syncPathInput').value.trim() || 'data.json';

  if (!token) {
    alert('Please paste your GitHub Personal Access Token first.');
    document.getElementById('syncTokenInput').focus();
    return;
  }

  const targetChanged = owner !== syncConfig.owner || repo !== syncConfig.repo || branch !== syncConfig.branch || path !== syncConfig.path;
  if (targetChanged) {
    syncConfig.lastSha = '';
    syncConfig.lastSyncedAt = '';
  }

  syncConfig.token = token;
  syncConfig.owner = owner;
  syncConfig.repo = repo;
  syncConfig.branch = branch;
  syncConfig.path = path;
  saveSyncConfig();

  const ok = await syncWithGitHub('auto', { silent: false });
  if (ok) closeSync();
}

async function manualPull() {
  if (!syncConfig.token) return;
  if (syncConfig.dirty && !confirm('You have unsynced local changes. Pulling will overwrite them with GitHub’s version. Continue?')) {
    return;
  }
  await syncWithGitHub('pull', { silent: false });
}

async function manualPush() {
  if (!syncConfig.token) return;
  syncConfig.dirty = true;
  await syncWithGitHub('force-push', { silent: false });
}

function disconnectSync() {
  if (!confirm('Disconnect GitHub Sync on this browser? Your local watchlist will remain safe here.')) return;
  clearTimeout(syncRuntime.pushTimer);
  syncConfig.token = '';
  syncConfig.lastSha = '';
  syncConfig.lastSyncedAt = '';
  syncConfig.dirty = false;
  syncRuntime.status = 'idle';
  syncRuntime.error = '';
  saveSyncConfig();
  document.getElementById('syncTokenInput').value = '';
  updateSyncUI();
  showToast('Disconnected from GitHub Sync');
}

// ============================================================================
// Core App Actions & Rendering
// ============================================================================

function clearSurprise() {
  const banner = document.getElementById('surpriseBanner');
  if (banner) banner.innerHTML = '';
}

function setView(v) {
  state.view = v;
  clearSurprise();
  save(false);
  render();
}

function setTab(tabId) {
  state.tab = tabId;
  clearSurprise();
  save(false);
  render();
}

function initTheme() {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t) document.documentElement.setAttribute('data-theme', t);
  } catch (e) {}
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') ||
    (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch (e) {}
}

function addItem() {
  const input = document.getElementById('addInput');
  const val = input.value.trim();
  if (!val) return;

  const targetCategory = state.tab === 'all' ? 'movies' : state.tab;
  const item = makeItem(targetCategory, val, state.view);
  item.o = itemCounter + 10000;
  item.u = Date.now();
  state.items.push(item);
  input.value = '';
  save(true);
  render();
}

function surprise() {
  const pool = state.items.filter(i => (state.tab === 'all' || i.c === state.tab) && !i.d);
  const banner = document.getElementById('surpriseBanner');

  if (!pool.length) {
    banner.innerHTML = `
      <div class="surprise-box">
        <span>🎉 You've watched everything here! Time to add more titles.</span>
        <button class="btn" onclick="clearSurprise()">Dismiss</button>
      </div>
    `;
    return;
  }

  const pick = pool[Math.floor(Math.random() * pool.length)];
  const trailerQuery = encodeURIComponent(pick.t + ' ' + (pick.y || '') + ' trailer');

  banner.innerHTML = `
    <div class="surprise-box">
      <div>
        <div class="surprise-meta">Tonight’s pick · ${getCategoryName(pick.c)}${pick.k ? ` (Priority #${pick.k})` : ''}</div>
        <div class="surprise-title">${esc(pick.t)} <span class="surprise-meta">${esc(pick.y)}</span></div>
      </div>
      <div class="surprise-actions">
        <button class="btn btn-primary" onclick="toggleWatched('${pick.id}')">✓ Mark Watched</button>
        <button class="btn" onclick="surprise()">🎲 Another</button>
        <a class="btn" href="https://www.youtube.com/results?search_query=${trailerQuery}" target="_blank" rel="noopener">▶ Trailer</a>
      </div>
    </div>
  `;
}

function toggleWatched(id) {
  const item = state.items.find(x => x.id === id);
  if (!item) return;
  item.d = item.d ? 0 : 1;
  if (!item.d) item.r = 0;
  item.u = Date.now();

  clearSurprise();
  save(true);
  render();
}

function setRating(id, rating) {
  const item = state.items.find(x => x.id === id);
  if (!item) return;
  item.r = item.r === rating ? 0 : rating;
  item.u = Date.now();
  save(true);
  render();
}

function hoverStars(itemId, score) {
  for (let s = 1; s <= 5; s++) {
    const el = document.getElementById(`star_${itemId}_${s}`);
    if (el) el.className = `star ${s <= score ? 'active' : ''}`;
  }
}

function resetStars(itemId, currentRating) {
  for (let s = 1; s <= 5; s++) {
    const el = document.getElementById(`star_${itemId}_${s}`);
    if (el) el.className = `star ${s <= currentRating ? 'active' : ''}`;
  }
}

function deleteItem(id) {
  const index = state.items.findIndex(x => x.id === id);
  if (index === -1) return;
  const removed = state.items[index];
  lastDeleted = { item: { ...removed }, index };

  state.items = state.items.filter(x => x.id !== id);
  save(true);
  render();

  showToast(`Removed “${removed.t}”`, () => {
    if (!lastDeleted) return;
    const { item, index: restoreAt } = lastDeleted;
    lastDeleted = null;
    item.u = Date.now();
    state.items.splice(Math.min(restoreAt, state.items.length), 0, item);
    save(true);
    render();
    showToast(`Restored “${item.t}”`);
  });
}

function clearSearch() {
  const input = document.getElementById('searchInput');
  input.value = '';
  render();
  input.focus();
}

function render() {
  const items = state.items;
  const watched = items.filter(i => i.d);
  const rated = watched.filter(i => i.r > 0);
  const avg = rated.length ? (rated.reduce((a, b) => a + b.r, 0) / rated.length).toFixed(1) + ' ★' : '—';
  const pct = items.length ? Math.round((watched.length / items.length) * 100) : 0;

  document.getElementById('progressText').textContent =
    `Finished ${watched.length} of ${items.length} titles (${pct}%) · Avg rating: ${avg}`;

  document.getElementById('statsGrid').innerHTML = [
    [watched.length, 'Watched'],
    [items.length - watched.length, 'To watch'],
    [pct + '%', 'Completed'],
    [avg, 'Avg rating']
  ].map(s => `
    <div class="stat-card">
      <span class="stat-value">${s[0]}</span>
      <span class="stat-label">${s[1]}</span>
    </div>
  `).join('');

  const allTotal = items.length;
  const allWatched = watched.length;
  const allPct = allTotal ? (allWatched / allTotal) * 100 : 0;
  const isAllActive = state.tab === 'all' ? 'active' : '';

  let catsHtml = `
    <button class="cat-btn cat-btn-all ${isAllActive}" style="--cat-color: #818cf8" onclick="setTab('all')">
      <div class="cat-title-row">
        <span>🌟 All</span>
        <span class="cat-count">${allWatched}/${allTotal}</span>
      </div>
      <div class="cat-progress">
        <div class="cat-progress-fill" style="width:${allPct}%;"></div>
      </div>
    </button>
  `;

  catsHtml += CATEGORIES.map(cat => {
    const catItems = items.filter(i => i.c === cat.id);
    const catWatched = catItems.filter(i => i.d).length;
    const catPct = catItems.length ? (catWatched / catItems.length) * 100 : 0;
    const isActive = state.tab === cat.id ? 'active' : '';

    return `
      <button class="cat-btn ${isActive}" style="--cat-color:${cat.color}" onclick="setTab('${cat.id}')">
        <div class="cat-title-row">
          <span>${cat.name}</span>
          <span class="cat-count">${catWatched}/${catItems.length}</span>
        </div>
        <div class="cat-progress">
          <div class="cat-progress-fill" style="width:${catPct}%;"></div>
        </div>
      </button>
    `;
  }).join('');

  document.getElementById('categoriesBar').innerHTML = catsHtml;

  document.getElementById('viewToWatch').className = state.view === 0 ? 'active' : '';
  document.getElementById('viewWatched').className = state.view === 1 ? 'active' : '';

  const currentCatName = state.tab === 'all' ? 'Watchlist' : getCategoryName(state.tab);
  document.getElementById('addInput').placeholder =
    `Add to ${state.view ? 'Already Watched' : 'To Watch'} · ${currentCatName}…`;

  const q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
  document.getElementById('clearSearchBtn').style.display = q ? 'block' : 'none';

  const sortSelect = document.getElementById('sortSelect');
  const sortVal = sortSelect.value;
  if (sortVal !== state.sort) {
    state.sort = sortVal;
    save(false);
  }

  let list = items.filter(i => (state.tab === 'all' || i.c === state.tab) && i.d === state.view);
  if (q) {
    list = list.filter(i => i.t.toLowerCase().includes(q) || (i.y && i.y.toLowerCase().includes(q)));
  }

  list.sort((a, b) => {
    if (sortVal === 'y-desc') return (parseInt(b.y) || 0) - (parseInt(a.y) || 0);
    if (sortVal === 'y-asc') return (parseInt(a.y) || 0) - (parseInt(b.y) || 0);
    if (sortVal === 't-asc') return a.t.localeCompare(b.t);
    if (sortVal === 't-desc') return b.t.localeCompare(a.t);
    if (sortVal === 'r-desc') return (b.r || 0) - (a.r || 0);
    return sortByCuratedOrder(a, b);
  });

  const listEl = document.getElementById('itemsList');
  if (!list.length) {
    let hintHtml = '';
    if (q) {
      const altMatches = items.filter(i => i.t.toLowerCase().includes(q) || (i.y && i.y.toLowerCase().includes(q)));
      if (altMatches.length > 0) {
        const firstMatch = altMatches[0];
        const targetTab = altMatches.some(m => m.c !== state.tab) ? 'all' : state.tab;
        const targetView = firstMatch.d;
        const viewLabel = targetView ? 'Already Watched' : 'To Watch';
        hintHtml = `
          <div class="empty-hint-box">
            <span>Found <b>${altMatches.length}</b> match in <b>${targetTab === 'all' ? 'All Categories · ' : ''}${viewLabel}</b>.</span>
            <button type="button" class="btn btn-primary" onclick="state.tab='${targetTab}'; state.view=${targetView}; save(false); render();">Show Match</button>
          </div>
        `;
      }
    }
    listEl.innerHTML = `<div class="empty-msg">${q ? 'No matching titles in this view.' : 'Nothing here yet.'}${hintHtml}</div>`;
    return;
  }

  listEl.innerHTML = list.map(item => {
    const initial = esc(item.t.replace(/^The\s+/i, '').charAt(0).toUpperCase());
    const catColor = getCategoryColor(item.c);
    const catName = getCategoryName(item.c);
    const trailerQuery = encodeURIComponent(item.t + ' ' + (item.y ? item.y.substring(0, 4) : '') + ' trailer');

    let starsHtml = '';
    if (item.d) {
      starsHtml = `<div class="stars" onmouseleave="resetStars('${item.id}', ${item.r})" title="${item.r ? item.r + ' / 5 stars' : 'Click to rate'}">`;
      for (let s = 1; s <= 5; s++) {
        starsHtml += `<span class="star ${s <= item.r ? 'active' : ''}"
          id="star_${item.id}_${s}"
          onmouseenter="hoverStars('${item.id}', ${s})"
          onclick="setRating('${item.id}', ${s})">★</span>`;
      }
      starsHtml += '</div>';
    }

    return `
      <div class="card" style="--cat-color:${catColor};">
        <div class="card-avatar" title="${catName}">${initial}</div>
        <div class="card-info">
          <a class="card-title" href="https://www.youtube.com/results?search_query=${trailerQuery}" target="_blank" rel="noopener" title="Watch trailer on YouTube">
            ${esc(item.t)}
          </a>
          <div class="card-meta">
            <span>${esc(item.y)}</span>
            ${state.tab === 'all' ? ` · <span style="color:${catColor};font-weight:600;">${catName}</span>` : ''}
            ${item.k ? ` · <span class="rank-tag">Priority #${item.k}</span>` : ''}
            <a class="trailer-pill" href="https://www.youtube.com/results?search_query=${trailerQuery}" target="_blank" rel="noopener" title="Watch trailer on YouTube">
              ▶ Trailer
            </a>
          </div>
        </div>
        <div class="card-actions">
          ${starsHtml}
          <div class="card-btns">
            <button class="card-btn" onclick="toggleWatched('${item.id}')">${item.d ? '↩' : '✓ Watched'}</button>
            <button class="card-btn card-btn-delete" onclick="deleteItem('${item.id}')" aria-label="Delete" title="Remove title">✕</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ============================================================================
// Backup Modal Handlers
// ============================================================================

function openBackup() {
  const dlg = document.getElementById('backupDialog');
  if (dlg && dlg.showModal) dlg.showModal();
}

function closeBackup() {
  const dlg = document.getElementById('backupDialog');
  if (dlg && dlg.close) dlg.close();
}

function sortByCuratedOrder(a, b) {
  if (a.k && b.k) return a.k - b.k;
  if (a.k) return -1;
  if (b.k) return 1;
  return (a.o || 0) - (b.o || 0);
}

function triggerFileDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadReadableList() {
  const items = state.items;
  const watched = items.filter(i => i.d);
  const toWatch = items.filter(i => !i.d);
  const rated = watched.filter(i => i.r > 0);
  const avg = rated.length ? (rated.reduce((a, b) => a + b.r, 0) / rated.length).toFixed(1) + ' ★' : '—';
  const pct = items.length ? Math.round((watched.length / items.length) * 100) : 0;
  const today = new Date().toISOString().split('T')[0];
  const ownerName = getOwnerDisplayName();
  const safeSlug = ownerName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'my';

  const lines = [
    '============================================================',
    `${ownerName.toUpperCase()}'S WATCHLIST`,
    `Exported: ${today}`,
    `Summary: ${watched.length} Watched | ${toWatch.length} To Watch | ${items.length} Total (${pct}% Completed)`,
    `Average Rating: ${avg}`,
    '============================================================',
    ''
  ];

  const appendSection = (sectionTitle, subset, isWatchedSection) => {
    lines.push(`${sectionTitle} (${subset.length})`);
    lines.push('------------------------------------------------------------');
    if (!subset.length) {
      lines.push('  (None yet)');
      lines.push('');
      return;
    }

    CATEGORIES.forEach(cat => {
      const catItems = subset.filter(i => i.c === cat.id).sort(sortByCuratedOrder);
      if (!catItems.length) return;
      lines.push('');
      lines.push(`* ${cat.name} (${catItems.length})`);
      catItems.forEach((item, idx) => {
        const yearPart = item.y ? ` (${item.y})` : '';
        const extra = isWatchedSection
          ? (item.r > 0 ? ` — ${'★'.repeat(item.r)} (${item.r}/5)` : '')
          : (item.k ? ` [Priority #${item.k}]` : '');
        lines.push(`  ${idx + 1}. ${item.t}${yearPart}${extra}`);
      });
    });
    lines.push('');
  };

  appendSection('[1] ALREADY WATCHED', watched, true);
  appendSection('[2] TO WATCH', toWatch, false);

  triggerFileDownload(`${safeSlug}_watchlist_${today}.txt`, lines.join('\r\n'), 'text/plain;charset=utf-8');
  showToast('⬇️ Downloaded complete watchlist (.txt)');
}

function exportCSV() {
  const today = new Date().toISOString().split('T')[0];
  const ownerName = getOwnerDisplayName();
  const safeSlug = ownerName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'my';
  const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Category', 'Status', 'Title', 'Year', 'Rating', 'PriorityRank']];

  const sorted = [...state.items].sort((a, b) => {
    if (a.d !== b.d) return b.d - a.d;
    if (a.c !== b.c) return a.c.localeCompare(b.c);
    return sortByCuratedOrder(a, b);
  });

  sorted.forEach(item => {
    rows.push([
      getCategoryName(item.c),
      item.d ? 'Already Watched' : 'To Watch',
      item.t,
      item.y || '',
      item.r > 0 ? item.r : '',
      item.k || ''
    ]);
  });

  const csvContent = '\uFEFF' + rows.map(r => r.map(csvCell).join(',')).join('\r\n');
  triggerFileDownload(`${safeSlug}_watchlist_${today}.csv`, csvContent, 'text/csv;charset=utf-8');
  showToast('📊 Downloaded spreadsheet (.csv)');
}

function exportData() {
  const today = new Date().toISOString().split('T')[0];
  const ownerName = getOwnerDisplayName();
  const safeSlug = ownerName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'my';
  triggerFileDownload(`${safeSlug}_watchlist_${today}.json`, JSON.stringify(state, null, 2), 'application/json;charset=utf-8');
  showToast('📥 Exported JSON backup');
}

function importData(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      if (data && Array.isArray(data.items)) {
        state.items = data.items;
        itemCounter = state.items.length + 1000;
        save(true);
        render();
        closeBackup();
        showToast(`Imported ${data.items.length} titles!`);
      } else {
        alert('Invalid backup file.');
      }
    } catch (err) {
      alert('Error parsing file.');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function resetToDefaults() {
  if (confirm('Reset your watchlist back to the default titles? All current ratings and changes will be reset.')) {
    seed();
    save(true);
    render();
    closeBackup();
    showToast('Reset to defaults');
  }
}

// ============================================================================
// Firebase Authentication & Per-User Firestore Cloud Sync
// ============================================================================

function isFirebaseConfigured() {
  return Boolean(typeof firebase !== 'undefined' && FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
}

function initFirebase() {
  if (!isFirebaseConfigured()) {
    updateAuthUI();
    return false;
  }

  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }
    fbAuth = firebase.auth();
    fbDb = firebase.firestore();
    if (fbDb.enablePersistence) {
      fbDb.enablePersistence({ synchronizeTabs: true }).catch(() => {});
    }
    fbAuth.onAuthStateChanged(handleAuthStateChanged);
    return true;
  } catch (err) {
    console.error('Firebase init failed:', err);
    updateAuthUI();
    return false;
  }
}

function handleAuthStateChanged(user) {
  if (cloudSync.unsubscribeSnapshot) {
    cloudSync.unsubscribeSnapshot();
    cloudSync.unsubscribeSnapshot = null;
  }
  clearTimeout(cloudSync.saveTimer);
  cloudSync.pendingSave = false;

  if (!user) {
    currentUser = null;
    cloudSync.status = 'idle';
    cloudSync.error = '';
    load(STORAGE_KEY, true);
    document.getElementById('sortSelect').value = state.sort || 'o';
    updateAppBranding();
    render();
    updateAuthUI();
    return;
  }

  currentUser = user;
  closeAuthDialog();

  // Immediately render per-user cached data if available while Firestore connects
  const cachedLoaded = load(activeStorageKey(), false);
  if (cachedLoaded) {
    document.getElementById('sortSelect').value = state.sort || 'o';
    updateAppBranding();
    render();
  }

  cloudSync.status = 'syncing';
  updateAuthUI();

  const docRef = fbDb.collection('watchlists').doc(user.uid);
  cloudSync.unsubscribeSnapshot = docRef.onSnapshot(
    doc => {
      if (doc.exists) {
        closeOnboardingDialog();
        const data = doc.data() || {};

        if (doc.metadata && doc.metadata.hasPendingWrites) {
          cloudSync.status = 'syncing';
          updateAuthUI();
          return;
        }

        if (Array.isArray(data.items) && !cloudSync.pendingSave) {
          const remoteTime = data.updatedAt || '';
          const localTime = state.updatedAt || '';
          if (!cachedLoaded || !localTime || (remoteTime && remoteTime >= localTime)) {
            state.items = data.items;
            state.updatedAt = remoteTime || new Date().toISOString();
            if (data.ownerName) state.ownerName = data.ownerName;
            itemCounter = state.items.length + 1000;
            save(false);
            updateAppBranding();
            render();
          }
        }

        cloudSync.status = 'synced';
        cloudSync.lastSyncedAt = new Date().toISOString();
        cloudSync.error = '';
        updateAuthUI();
      } else {
        cloudSync.status = 'synced';
        updateAuthUI();
        openOnboardingDialog();
      }
    },
    err => {
      cloudSync.status = 'error';
      cloudSync.error = err.message || 'Cloud sync failed';
      updateAuthUI();
      showToast('⚠️ Cloud sync error: ' + cloudSync.error);
    }
  );
}

function scheduleFirestoreSave(delayMs = 450) {
  if (!currentUser || !fbDb) return;
  cloudSync.pendingSave = true;
  cloudSync.status = 'syncing';
  updateAuthUI();

  clearTimeout(cloudSync.saveTimer);
  cloudSync.saveTimer = setTimeout(() => {
    flushFirestoreSave();
  }, delayMs);
}

async function flushFirestoreSave() {
  if (!currentUser || !fbDb) return;
  clearTimeout(cloudSync.saveTimer);
  cloudSync.saveTimer = null;

  try {
    await fbDb.collection('watchlists').doc(currentUser.uid).set({
      ownerName: getOwnerDisplayName(),
      updatedAt: state.updatedAt || new Date().toISOString(),
      items: state.items
    });
    cloudSync.pendingSave = false;
    cloudSync.status = 'synced';
    cloudSync.lastSyncedAt = new Date().toISOString();
    cloudSync.error = '';
  } catch (err) {
    cloudSync.pendingSave = false;
    cloudSync.status = 'error';
    cloudSync.error = err.message || 'Could not save to cloud';
    showToast('⚠️ Failed to save: ' + cloudSync.error);
  }
  updateAuthUI();
}

function updateAuthUI() {
  const authBtn = document.getElementById('authBtn');
  const authLabel = document.getElementById('authLabel');
  const syncBtn = document.getElementById('syncBtn');
  const badge = document.getElementById('cloudStatusBadge');
  const lastTime = document.getElementById('cloudLastTime');
  const avatar = document.getElementById('accountAvatar');
  const nameText = document.getElementById('accountNameText');
  const emailText = document.getElementById('accountEmailText');
  const nameInput = document.getElementById('profileDisplayNameInput');

  if (!authBtn || !authLabel) return;

  authBtn.classList.remove('is-synced', 'is-syncing', 'is-error');

  if (!currentUser) {
    authLabel.textContent = '👤 Sign In';
    if (syncBtn) syncBtn.style.display = 'inline-flex';
    return;
  }

  // Hide manual GitHub Sync pill when signed into per-user cloud account
  if (syncBtn) syncBtn.style.display = 'none';

  const displayName = getOwnerDisplayName();
  const shortName = displayName.split(/\s+/)[0];
  authLabel.textContent = shortName;

  if (cloudSync.status === 'syncing') {
    authBtn.classList.add('is-syncing');
    if (badge) {
      badge.textContent = '⏳ Saving to Cloud…';
      badge.className = 'sync-badge';
    }
  } else if (cloudSync.status === 'error') {
    authBtn.classList.add('is-error');
    if (badge) {
      badge.textContent = '⚠️ ' + (cloudSync.error || 'Sync Error');
      badge.className = 'sync-badge err';
    }
  } else {
    authBtn.classList.add('is-synced');
    if (badge) {
      badge.textContent = '☁️ Synced in Real Time';
      badge.className = 'sync-badge ok';
    }
  }

  if (lastTime) {
    lastTime.textContent = cloudSync.lastSyncedAt
      ? 'Updated ' + new Date(cloudSync.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '';
  }
  if (avatar) avatar.textContent = displayName.charAt(0).toUpperCase();
  if (nameText) nameText.textContent = displayName;
  if (emailText) emailText.textContent = currentUser.email || '';
  if (nameInput && document.activeElement !== nameInput) nameInput.value = displayName;
}

// ============================================================================
// Auth, Account & Onboarding Modals
// ============================================================================

function openAuthOrAccount() {
  if (currentUser) {
    updateAuthUI();
    const dlg = document.getElementById('accountDialog');
    if (dlg && dlg.showModal) dlg.showModal();
    return;
  }
  clearAuthError();
  const dlg = document.getElementById('authDialog');
  if (dlg && dlg.showModal) dlg.showModal();
}

function closeAuthDialog() {
  const dlg = document.getElementById('authDialog');
  if (dlg && dlg.close) dlg.close();
}

function closeAccountDialog() {
  const dlg = document.getElementById('accountDialog');
  if (dlg && dlg.close) dlg.close();
}

function openOnboardingDialog() {
  const keepBtn = document.getElementById('onboardKeepLocalBtn');
  if (keepBtn) {
    let hasLocal = false;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items) && parsed.items.length) {
          const wCount = parsed.items.filter(i => i.d).length;
          const tCount = parsed.items.length - wCount;
          keepBtn.textContent = `✨ Keep My Current List (${wCount} Watched, ${tCount} To Watch)`;
          hasLocal = true;
        }
      }
    } catch (e) {}
    keepBtn.style.display = hasLocal ? 'inline-flex' : 'none';
  }

  const dlg = document.getElementById('onboardingDialog');
  if (dlg && dlg.showModal && !dlg.open) dlg.showModal();
}

function closeOnboardingDialog() {
  const dlg = document.getElementById('onboardingDialog');
  if (dlg && dlg.close && dlg.open) dlg.close();
}

async function finishOnboarding(choice) {
  if (!currentUser || !fbDb) return;

  if (choice === 'local') {
    load(STORAGE_KEY, true);
  } else if (choice === 'starter') {
    seedStarterToWatch();
  } else {
    state.items = [];
  }

  state.ownerName = getOwnerDisplayName();
  state.updatedAt = new Date().toISOString();
  save(false);
  updateAppBranding();
  render();
  closeOnboardingDialog();

  await flushFirestoreSave();
  showToast('🎉 Your personal watchlist is ready!');
}

function switchAuthMode(mode) {
  authMode = mode;
  clearAuthError();
  const isSignup = mode === 'signup';
  document.getElementById('authTabLogin').className = `auth-tab ${!isSignup ? 'active' : ''}`;
  document.getElementById('authTabSignup').className = `auth-tab ${isSignup ? 'active' : ''}`;
  document.getElementById('authNameGroup').style.display = isSignup ? 'flex' : 'none';
  document.getElementById('forgotRow').style.display = isSignup ? 'none' : 'flex';
  document.getElementById('authSubmitBtn').textContent = isSignup ? 'Create Account' : 'Sign In';
  document.getElementById('authModalTitle').textContent = isSignup ? '✨ Create Your Watchlist Account' : '👤 Sign In to Your Watchlist';
}

function toggleAuthPassword() {
  const input = document.getElementById('authPasswordInput');
  if (input) input.type = input.type === 'password' ? 'text' : 'password';
}

function showAuthError(msg) {
  const el = document.getElementById('authErrorMsg');
  if (!el) return;
  el.textContent = msg;
  el.style.display = 'block';
}

function clearAuthError() {
  const el = document.getElementById('authErrorMsg');
  if (el) el.style.display = 'none';
}

function requireFirebaseConfigured() {
  if (isFirebaseConfigured() && fbAuth) return true;
  showAuthError('Login is almost ready! Paste your Firebase project config into FIREBASE_CONFIG in script.js.');
  return false;
}

async function signInWithGoogle() {
  clearAuthError();
  if (!requireFirebaseConfigured()) return;
  const provider = new firebase.auth.GoogleAuthProvider();
  try {
    await fbAuth.signInWithPopup(provider);
    showToast('Signed in with Google!');
  } catch (err) {
    if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment') {
      await fbAuth.signInWithRedirect(provider);
    } else if (err.code !== 'auth/popup-closed-by-user') {
      showAuthError(err.message || 'Google sign-in failed.');
    }
  }
}

async function submitEmailAuth(event) {
  event.preventDefault();
  clearAuthError();
  if (!requireFirebaseConfigured()) return;

  const email = document.getElementById('authEmailInput').value.trim();
  const password = document.getElementById('authPasswordInput').value;
  const name = document.getElementById('authNameInput').value.trim();

  try {
    if (authMode === 'signup') {
      const cred = await fbAuth.createUserWithEmailAndPassword(email, password);
      if (name && cred.user && cred.user.updateProfile) {
        await cred.user.updateProfile({ displayName: name });
      }
      state.ownerName = name || email.split('@')[0];
      showToast('Account created!');
    } else {
      await fbAuth.signInWithEmailAndPassword(email, password);
      showToast('Welcome back!');
    }
  } catch (err) {
    showAuthError(err.message || 'Authentication failed.');
  }
}

async function resetUserPassword() {
  clearAuthError();
  if (!requireFirebaseConfigured()) return;
  const email = document.getElementById('authEmailInput').value.trim();
  if (!email) {
    showAuthError('Enter your email address above first, then click Forgot password.');
    document.getElementById('authEmailInput').focus();
    return;
  }
  try {
    await fbAuth.sendPasswordResetEmail(email);
    showToast('📧 Password reset email sent!');
  } catch (err) {
    showAuthError(err.message || 'Could not send reset email.');
  }
}

async function saveDisplayName() {
  if (!currentUser) return;
  const input = document.getElementById('profileDisplayNameInput');
  const newName = input.value.trim();
  if (!newName) return;

  state.ownerName = newName;
  if (currentUser.updateProfile) {
    currentUser.updateProfile({ displayName: newName }).catch(() => {});
  }
  updateAppBranding();
  save(true);
  updateAuthUI();
  showToast('Display name updated!');
}

async function signOutUser() {
  if (!fbAuth) return;
  if (cloudSync.pendingSave) {
    await flushFirestoreSave();
  }
  await fbAuth.signOut();
  closeAccountDialog();
  showToast('Signed out');
}

// ============================================================================
// Startup & Lifecycle Sync Hooks
// ============================================================================

function bindLifecycleEvents() {
  // Close native dialogs on backdrop click (except mandatory onboarding)
  ['authDialog', 'accountDialog', 'syncDialog', 'backupDialog'].forEach(id => {
    const dlg = document.getElementById(id);
    if (dlg) {
      dlg.addEventListener('click', e => {
        if (e.target === dlg) dlg.close();
      });
    }
  });

  // Keyboard shortcuts: '/' focuses search, Escape clears search when focused
  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    const isInput = tag === 'input' || tag === 'textarea' || tag === 'select';
    const searchInput = document.getElementById('searchInput');

    if (e.key === '/' && !isInput) {
      e.preventDefault();
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      }
    } else if (e.key === 'Escape' && document.activeElement === searchInput && searchInput.value) {
      clearSearch();
    }
  });

  // Sync queued changes when internet returns
  window.addEventListener('online', () => {
    if (currentUser && cloudSync.pendingSave) {
      flushFirestoreSave();
    } else if (!currentUser && syncConfig.token && syncConfig.dirty) {
      syncWithGitHub('push', { silent: true });
    }
  });

  // Flush pending push when leaving tab, or pull updates when returning
  document.addEventListener('visibilitychange', () => {
    if (currentUser) {
      if (document.visibilityState === 'hidden' && cloudSync.saveTimer) {
        flushFirestoreSave();
      }
      return;
    }

    if (!syncConfig.token) return;
    if (document.visibilityState === 'hidden') {
      if (syncRuntime.pushTimer) {
        clearTimeout(syncRuntime.pushTimer);
        syncRuntime.pushTimer = null;
        syncWithGitHub('push', { silent: true, keepalive: true });
      }
    } else if (document.visibilityState === 'visible') {
      const elapsed = Date.now() - syncRuntime.lastCheckAt;
      if (elapsed > 15000 && !syncConfig.dirty) {
        syncWithGitHub('auto', { silent: true });
      }
    }
  });
}

initTheme();
loadSyncConfig();
load();
document.getElementById('sortSelect').value = state.sort || 'o';
updateAppBranding();
render();
updateSyncUI();
bindLifecycleEvents();

if (!initFirebase() && syncConfig.token) {
  syncWithGitHub('auto', { silent: true });
}
