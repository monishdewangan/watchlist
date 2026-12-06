// ============================================================================
// LocalStorage Persistence, Starter Seeding & Legacy Migration
// ============================================================================

import {
  CATEGORIES,
  STORAGE_KEY,
  MIGRATION_KEY,
  LEGACY_GITHUB_SYNC_KEY,
  makeItem,
  validateAndSanitizePayload
} from './data.js';
import { state, cloudSync, runtime, nextTimestamp, allocateOrder, syncOrderCursor } from './state.js';

let syncSaveHook = null;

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

export function seedStarterToWatch() {
  const ts = nextTimestamp();
  state.items = [];
  runtime.orderCursor = 1;
  CATEGORIES.forEach((cat) => {
    const list = runtime.seedData[cat.id];
    if (!Array.isArray(list)) return;
    list.forEach((line, idx) => {
      const item = makeItem(cat.id, line, 0, idx + 1, allocateOrder());
      item.u = ts;
      state.items.push(item);
    });
  });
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

        if (storageKey === STORAGE_KEY && !hasMigrated) {
          const watchedItems = state.items.filter((i) => i.d === 1);
          const newToWatchItems = [];
          CATEGORIES.forEach((cat) => {
            const list = runtime.seedData[cat.id];
            if (!Array.isArray(list)) return;
            list.forEach((line, idx) => {
              newToWatchItems.push(makeItem(cat.id, line, 0, idx + 1, allocateOrder()));
            });
          });
          state.items = [...watchedItems, ...newToWatchItems];
          save(false);
          localStorage.setItem(MIGRATION_KEY, 'true');
        }
        return true;
      }
    }
  } catch {}

  if (!allowSeed) return false;
  seedStarterToWatch();
  save(false);
  try {
    localStorage.setItem(MIGRATION_KEY, 'true');
  } catch {}
  return true;
}

export function purgeLegacyGitHubSync() {
  try {
    localStorage.removeItem(LEGACY_GITHUB_SYNC_KEY);
  } catch {}
}
