// ============================================================================
// Firestore Modular Per-Item Sync Engine (Tombstones, Merge & Offline Queue)
// ============================================================================

import { getLoadedFirebaseSdk } from './firebase-sdk.js';

import {
  ALLOWED_VIEW_MODES,
  MAX_OWNER_NAME_LENGTH,
  sanitizeTitle,
  validateAndSanitizeItem,
  validateAndSanitizePayload,
  mergeItem,
  mapFirebaseError
} from './data.js';
import { state, cloudSync, runtime, nextTimestamp, syncOrderCursor, getOwnerDisplayName } from './state.js';
import { showToast, closeDialog, updateAppBranding } from './ui.js';
import { save, savePendingQueue, setSyncSaveHook, syncCuratedBannerState } from './storage.js';
import { render } from './render.js';

let authUiUpdater = null;

export function setAuthUiUpdater(fn) {
  authUiUpdater = fn;
}

function refreshAuthUi() {
  if (authUiUpdater) authUiUpdater();
}

export function toFirestoreItem(item) {
  const docData = {
    id: item.id,
    c: item.c,
    t: item.t,
    y: item.y || '',
    d: item.d ? 1 : 0,
    r: Number.parseInt(item.r, 10) || 0,
    o: Number(item.o) || 0,
    k: Number.parseInt(item.k, 10) || 0,
    u: Number(item.u) || 0,
    deleted: Boolean(item.deleted)
  };
  if (item.note) docData.note = String(item.note).slice(0, 500);
  if (item.watchedAt) docData.watchedAt = String(item.watchedAt).slice(0, 24);
  if (item.meta && typeof item.meta === 'object') {
    docData.meta = item.meta;
  }
  return docData;
}

export async function commitItemBatches(uid, itemsList) {
  const sdk = getLoadedFirebaseSdk();
  if (!sdk || !runtime.fbDb) throw new Error('Cloud sync unavailable');
  const { collection, doc, writeBatch } = sdk;
  const BATCH_LIMIT = 450;
  const itemsCol = collection(runtime.fbDb, 'watchlists', uid, 'items');
  for (let i = 0; i < itemsList.length; i += BATCH_LIMIT) {
    const batch = writeBatch(runtime.fbDb);
    itemsList.slice(i, i + BATCH_LIMIT).forEach((item) => {
      batch.set(doc(itemsCol, item.id), toFirestoreItem(item));
    });
    await batch.commit();
  }
}

export async function migrateLegacyRootDocIfNeeded(uid, rootData) {
  const sdk = getLoadedFirebaseSdk();
  if (!sdk || !runtime.fbDb) return;
  const { doc, setDoc } = sdk;
  const legacyCheck = validateAndSanitizePayload({
    items: rootData.items,
    ownerName: rootData.ownerName,
    updatedAt: rootData.updatedAt
  });
  const ts = nextTimestamp();
  const migratedItems = legacyCheck.items.map((it) => ({
    ...it,
    u: it.u > 0 ? it.u : ts,
    deleted: Boolean(it.deleted)
  }));

  if (migratedItems.length > 0) {
    await commitItemBatches(uid, migratedItems);
  }

  await setDoc(doc(runtime.fbDb, 'watchlists', uid), {
    ownerName: (legacyCheck.ownerName || getOwnerDisplayName()).slice(0, MAX_OWNER_NAME_LENGTH),
    updatedAt: new Date().toISOString(),
    migratedV3: true,
    viewMode: ALLOWED_VIEW_MODES.has(state.viewMode) ? state.viewMode : 'list'
  });

  if (legacyCheck.ownerName) state.ownerName = legacyCheck.ownerName;
  state.items = migratedItems;
  syncOrderCursor();
  save(false);
  updateAppBranding();
  render();
  showToast('Upgraded watchlist to per-item cloud sync');
}

export function tearDownSyncListeners() {
  if (cloudSync.unsubscribeItems) {
    cloudSync.unsubscribeItems();
    cloudSync.unsubscribeItems = null;
  }
  if (cloudSync.unsubscribeRoot) {
    cloudSync.unsubscribeRoot();
    cloudSync.unsubscribeRoot = null;
  }
  clearTimeout(cloudSync.saveTimer);
  cloudSync.saveTimer = null;
}

export function attachPerItemListeners(uid) {
  const sdk = getLoadedFirebaseSdk();
  if (!sdk || !runtime.fbDb) return;
  const { collection, doc, onSnapshot } = sdk;
  const rootRef = doc(runtime.fbDb, 'watchlists', uid);
  const itemsColRef = collection(runtime.fbDb, 'watchlists', uid, 'items');

  cloudSync.unsubscribeRoot = onSnapshot(
    rootRef,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() || {};
      if (data.ownerName && !cloudSync.pendingRoot) {
        const cleanName = sanitizeTitle(data.ownerName).slice(0, MAX_OWNER_NAME_LENGTH);
        if (cleanName && cleanName !== state.ownerName) {
          state.ownerName = cleanName;
          save(false);
          updateAppBranding();
          refreshAuthUi();
        }
      }
      if (
        ALLOWED_VIEW_MODES.has(data.viewMode) &&
        !cloudSync.pendingRoot &&
        state.viewMode !== data.viewMode
      ) {
        state.viewMode = data.viewMode;
        save(false);
        render();
      }
    },
    () => {}
  );

  cloudSync.unsubscribeItems = onSnapshot(
    itemsColRef,
    { includeMetadataChanges: true },
    (snapshot) => {
      closeDialog('onboardingDialog');

      const seenIds = new Set();
      const localMap = new Map(state.items.map((it) => [it.id, it]));
      let changed = false;

      snapshot.forEach((docSnap) => {
        const { item: remoteItem } = validateAndSanitizeItem(docSnap.data(), seenIds, runtime.orderCursor++);
        if (!remoteItem) return;
        const localItem = localMap.get(remoteItem.id);
        const merged = mergeItem(localItem, remoteItem);
        if (!localItem || JSON.stringify(localItem) !== JSON.stringify(merged)) {
          changed = true;
        }
        localMap.set(remoteItem.id, merged);
      });

      if (changed) {
        state.items = Array.from(localMap.values());
        syncOrderCursor();
        save(false);
        render();
      }
      syncCuratedBannerState();

      if (navigator.onLine === false) {
        cloudSync.status = 'offline';
      } else if (
        (snapshot.metadata && snapshot.metadata.hasPendingWrites) ||
        cloudSync.pendingIds.size > 0 ||
        cloudSync.inFlight
      ) {
        cloudSync.status = 'syncing';
      } else {
        cloudSync.status = 'synced';
        cloudSync.lastSyncedAt = new Date().toISOString();
        cloudSync.error = '';
      }
      refreshAuthUi();
    },
    (err) => {
      cloudSync.status = navigator.onLine === false ? 'offline' : 'error';
      cloudSync.error = mapFirebaseError(err);
      refreshAuthUi();
      if (navigator.onLine !== false) showToast(cloudSync.error);
    }
  );
}

export function scheduleFirestoreSave(delayMs = 350) {
  if (!runtime.currentUser || !runtime.fbDb) return;
  if (navigator.onLine === false) {
    cloudSync.status = 'offline';
    refreshAuthUi();
    return;
  }

  cloudSync.status = 'syncing';
  refreshAuthUi();
  clearTimeout(cloudSync.saveTimer);
  cloudSync.saveTimer = setTimeout(() => {
    flushPendingItems();
  }, delayMs);
}

export async function flushPendingItems() {
  const sdk = getLoadedFirebaseSdk();
  if (!sdk || !runtime.currentUser || !runtime.fbDb) return;
  const { doc, setDoc } = sdk;
  clearTimeout(cloudSync.saveTimer);
  cloudSync.saveTimer = null;

  if (navigator.onLine === false) {
    cloudSync.status = 'offline';
    refreshAuthUi();
    return;
  }
  if (cloudSync.inFlight) return;
  if (cloudSync.pendingIds.size === 0 && !cloudSync.pendingRoot) return;

  cloudSync.inFlight = true;
  cloudSync.status = 'syncing';
  refreshAuthUi();

  const uid = runtime.currentUser.uid;
  const idsSnapshot = Array.from(cloudSync.pendingIds);
  const rootWasPending = cloudSync.pendingRoot;

  const itemsToWrite = [];
  const sentTimestamps = new Map();
  idsSnapshot.forEach((id) => {
    const item = state.items.find((x) => x.id === id);
    if (item) {
      itemsToWrite.push(item);
      sentTimestamps.set(id, item.u);
    } else {
      cloudSync.pendingIds.delete(id);
    }
  });

  try {
    if (itemsToWrite.length > 0) {
      await commitItemBatches(uid, itemsToWrite);
    }
    if (rootWasPending) {
      await setDoc(doc(runtime.fbDb, 'watchlists', uid), {
        ownerName: getOwnerDisplayName().slice(0, MAX_OWNER_NAME_LENGTH),
        updatedAt: state.updatedAt || new Date().toISOString(),
        migratedV3: true,
        viewMode: ALLOWED_VIEW_MODES.has(state.viewMode) ? state.viewMode : 'list'
      });
      cloudSync.pendingRoot = false;
    }

    sentTimestamps.forEach((sentU, id) => {
      const latest = state.items.find((x) => x.id === id);
      if (!latest || latest.u === sentU) {
        cloudSync.pendingIds.delete(id);
      }
    });
    savePendingQueue();

    cloudSync.status = cloudSync.pendingIds.size > 0 ? 'syncing' : 'synced';
    cloudSync.lastSyncedAt = new Date().toISOString();
    cloudSync.error = '';
  } catch (err) {
    cloudSync.status = navigator.onLine === false ? 'offline' : 'error';
    cloudSync.error = mapFirebaseError(err);
    if (navigator.onLine !== false) showToast(cloudSync.error);
  } finally {
    cloudSync.inFlight = false;
    refreshAuthUi();
    if (
      (cloudSync.pendingIds.size > 0 || cloudSync.pendingRoot) &&
      navigator.onLine !== false &&
      cloudSync.status !== 'error'
    ) {
      scheduleFirestoreSave(250);
    }
  }
}

export async function initializeUserCloudDocument(uid) {
  const sdk = getLoadedFirebaseSdk();
  if (!sdk || !runtime.fbDb) return 'aborted';
  const { collection, doc, getDoc, getDocs, setDoc } = sdk;
  const rootRef = doc(runtime.fbDb, 'watchlists', uid);
  const itemsColRef = collection(runtime.fbDb, 'watchlists', uid, 'items');
  const rootSnap = await getDoc(rootRef);
  if (!runtime.currentUser || runtime.currentUser.uid !== uid) return 'aborted';

  if (!rootSnap.exists()) {
    const existingItemsSnap = await getDocs(itemsColRef);
    if (existingItemsSnap.empty) {
      cloudSync.status = navigator.onLine === false ? 'offline' : 'synced';
      refreshAuthUi();
      return 'needs-onboarding';
    }
    await setDoc(rootRef, {
      ownerName: getOwnerDisplayName().slice(0, MAX_OWNER_NAME_LENGTH),
      updatedAt: new Date().toISOString(),
      migratedV3: true,
      viewMode: ALLOWED_VIEW_MODES.has(state.viewMode) ? state.viewMode : 'list'
    });
  } else {
    const rootData = rootSnap.data() || {};
    if (!rootData.migratedV3 && Array.isArray(rootData.items)) {
      await migrateLegacyRootDocIfNeeded(uid, rootData);
    } else {
      if (rootData.ownerName && !cloudSync.pendingRoot) {
        state.ownerName = sanitizeTitle(rootData.ownerName).slice(0, MAX_OWNER_NAME_LENGTH);
        updateAppBranding();
      }
      if (
        ALLOWED_VIEW_MODES.has(rootData.viewMode) &&
        !cloudSync.pendingRoot &&
        state.viewMode !== rootData.viewMode
      ) {
        state.viewMode = rootData.viewMode;
        render();
      }
    }
  }
  return 'ready';
}

export async function deleteAllCloudDocsForUser(uid) {
  const sdk = getLoadedFirebaseSdk();
  if (!sdk || !runtime.fbDb) throw new Error('Cloud sync unavailable');
  const { collection, doc, getDocs, deleteDoc, writeBatch } = sdk;
  const itemsSnap = await getDocs(collection(runtime.fbDb, 'watchlists', uid, 'items'));
  const docsList = [];
  itemsSnap.forEach((d) => docsList.push(d.ref));
  for (let i = 0; i < docsList.length; i += 450) {
    const batch = writeBatch(runtime.fbDb);
    docsList.slice(i, i + 450).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
  await deleteDoc(doc(runtime.fbDb, 'watchlists', uid));
}

export async function syncItemMetaOnly(item) {
  const sdk = getLoadedFirebaseSdk();
  if (!sdk || !runtime.currentUser || !runtime.fbDb || navigator.onLine === false) return;
  if (!item || !item.meta || cloudSync.pendingIds.has(item.id)) return;
  const { doc, setDoc } = sdk;
  try {
    await setDoc(
      doc(runtime.fbDb, 'watchlists', runtime.currentUser.uid, 'items', item.id),
      { meta: item.meta },
      { merge: true }
    );
  } catch {
    // Metadata caching is best-effort and never blocks or outranks user edits
  }
}

setSyncSaveHook(() => scheduleFirestoreSave());
