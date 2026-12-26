// ============================================================================
// LocalStorage Persistence, Starter Seeding & Legacy Migration
// ============================================================================

import {
  CATEGORIES,
  STORAGE_KEY,
  MIGRATION_KEY,
  EDITION_KEY,
  LEGACY_GITHUB_SYNC_KEY,
  makeItem,
  validateAndSanitizePayload
} from './data.js';
import { state, cloudSync, runtime, nextTimestamp, allocateOrder, syncOrderCursor } from './state.js';
import { openDialog, closeDialog } from './ui.js';

let syncSaveHook = null;
let curatedDialogShown = false;

export function setSyncSaveHook(fn) {
  syncSaveHook = fn;
}

export function activeStorageKey() {
  return runtime.currentUser ? `monish-watchlist-cloud-${runtime.currentUser.uid}` : STORAGE_KEY;
}

export function activePendingKey() {
  return runtime.currentUser ? `monish-watchlist-pending-${runtime.currentUser.uid}` : '';
}

export function loadPendingQueue() {
  cloudSync.pendingIds.clear();
  cloudSync.pendingRoot = false;
  const key = activePendingKey();
  if (!key) return;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.ids)) {
      parsed.ids.forEach((id) => {
        if (typeof id === 'string' && id) cloudSync.pendingIds.add(id);
      });
    }
    cloudSync.pendingRoot = Boolean(parsed.root);
  } catch {}
}

export function savePendingQueue() {
  const key = activePendingKey();
  if (!key) return;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        ids: Array.from(cloudSync.pendingIds),
        root: cloudSync.pendingRoot
      })
    );
  } catch {}
}

export function buildCuratedWatchlistItems(includeWatched = true, ts = nextTimestamp()) {
  const built = [];
  let cursor = 1;
  if (includeWatched && runtime.seedData.watched && typeof runtime.seedData.watched === 'object') {
    CATEGORIES.forEach((cat) => {
      const watchedList = runtime.seedData.watched[cat.id];
      if (!Array.isArray(watchedList)) return;
      watchedList.forEach((entry, idx) => {
        const item = makeItem(cat.id, entry, 1, idx + 1, cursor++, { watchedAt: '' });
        item.u = ts;
        built.push(item);
      });
    });
  }
  CATEGORIES.forEach((cat) => {
    const list = runtime.seedData[cat.id];
    if (!Array.isArray(list)) return;
    list.forEach((entry, idx) => {
      const item = makeItem(cat.id, entry, 0, idx + 1, cursor++);
      item.u = ts;
      built.push(item);
    });
  });
  return { items: built, nextCursor: cursor };
}

export function seedStarterToWatch() {
  const ts = nextTimestamp();
  const { items, nextCursor } = buildCuratedWatchlistItems(false, ts);
  state.items = items;
  runtime.orderCursor = nextCursor;
}

export function seedDefaultWatchlist() {
  const ts = nextTimestamp();
  const { items, nextCursor } = buildCuratedWatchlistItems(true, ts);
  state.items = items;
  runtime.orderCursor = nextCursor;
}

export function save(markDirty = true, changedIds = [], rootChanged = false) {
  if (markDirty) {
    state.updatedAt = new Date().toISOString();
  }
  try {
    localStorage.setItem(activeStorageKey(), JSON.stringify(state));
  } catch {}

  if (markDirty && runtime.currentUser && runtime.fbDb) {
    changedIds.forEach((id) => {
      if (id) cloudSync.pendingIds.add(id);
    });
    if (rootChanged) cloudSync.pendingRoot = true;
    savePendingQueue();
    if (syncSaveHook) syncSaveHook();
  }
}

export function activeEditionKey() {
  return runtime.currentUser ? `${EDITION_KEY}-${runtime.currentUser.uid}` : EDITION_KEY;
}

export function syncCuratedBannerState() {
  const banner = document.getElementById('curatedUpdateBanner');
  if (!banner) return;
  const edKey = activeEditionKey();
  try {
    if (localStorage.getItem(edKey)) {
      banner.hidden = true;
      closeDialog('curatedUpdateDialog');
      return;
    }
  } catch {}
  const active = state.items.filter((i) => !i.deleted);
  const watched = active.filter((i) => i.d === 1);
  const kdramaWatched = watched.filter((i) => i.c === 'kdrama').length;
  const hasSig = (cat, title, expectedK = 0) =>
    active.some((i) => i.c === cat && i.t === title && (!expectedK || i.k === expectedK));
  const alreadyCurated =
    active.length >= 166 &&
    watched.length >= 67 &&
    kdramaWatched >= 3 &&
    hasSig('animem', 'Tokyo Godfathers', 6) &&
    hasSig('kdrama', 'Beyond Evil', 5) &&
    hasSig('movies', "Schindler's List", 1) &&
    hasSig('movies', '12 Angry Men', 25) &&
    hasSig('mseries', 'Planet of the Apes Reboot Trilogy', 4) &&
    hasSig('web', 'True Detective, Season 1', 4);
  if (alreadyCurated) {
    try {
      localStorage.setItem(EDITION_KEY, '1');
      localStorage.setItem(edKey, '1');
    } catch {}
    banner.hidden = true;
    closeDialog('curatedUpdateDialog');
    return;
  }
  banner.hidden = Boolean(!runtime.curatedUpdatePrompt && !runtime.currentUser);
  const shouldOpenModal = !banner.hidden && !curatedDialogShown && active.length >= 50 && !alreadyCurated;
  if (shouldOpenModal) {
    const dlg = document.getElementById('curatedUpdateDialog');
    if (dlg && !dlg.open) {
      curatedDialogShown = true;
      openDialog('curatedUpdateDialog');
    }
  }
}

export function load(storageKey = STORAGE_KEY, allowSeed = true) {
  try {
    const raw = localStorage.getItem(storageKey);
    const hasMigrated = localStorage.getItem(MIGRATION_KEY);

    if (raw) {
      const parsed = JSON.parse(raw);
      const checked = validateAndSanitizePayload(parsed);
      if (checked.valid) {
        state.items = checked.items;
        state.view = checked.view;
        state.tab = checked.tab;
        state.sort = checked.sort;
        state.viewMode = checked.viewMode || 'list';
        state.updatedAt = checked.updatedAt;
        state.ownerName = checked.ownerName;
        syncOrderCursor();

        if (checked.repairedCount > 0) save(false);

        if (storageKey === STORAGE_KEY) {
          if (!hasMigrated) {
            const watchedItems = state.items.filter((i) => i.d === 1);
            const newToWatchItems = [];
            CATEGORIES.forEach((cat) => {
              const list = runtime.seedData[cat.id];
              if (!Array.isArray(list)) return;
              list.forEach((entry, idx) => {
                newToWatchItems.push(makeItem(cat.id, entry, 0, idx + 1, allocateOrder()));
              });
            });
            state.items = [...watchedItems, ...newToWatchItems];
            save(false);
            localStorage.setItem(MIGRATION_KEY, 'true');
            localStorage.setItem(EDITION_KEY, '1');
          } else if (!localStorage.getItem(EDITION_KEY)) {
            runtime.curatedUpdatePrompt = true;
          }
        }
        return true;
      }
    }
  } catch {}

  if (!allowSeed) return false;
  seedDefaultWatchlist();
  save(false);
  try {
    localStorage.setItem(MIGRATION_KEY, 'true');
    localStorage.setItem(EDITION_KEY, '1');
  } catch {}
  return true;
}

export function purgeLegacyGitHubSync() {
  try {
    localStorage.removeItem(LEGACY_GITHUB_SYNC_KEY);
  } catch {}
}
