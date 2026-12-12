// ============================================================================
// Centralized Mutable Application State (No Window Globals)
// ============================================================================

import { PAGE_SIZE } from './data.js';

export const state = {
  items: [],
  view: 0,
  tab: 'all',
  sort: 'o',
  viewMode: 'list',
  updatedAt: '',
  ownerName: ''
};

export const cloudSync = {
  status: 'idle', // 'idle' | 'offline' | 'syncing' | 'synced' | 'error'
  lastSyncedAt: '',
  error: '',
  saveTimer: null,
  inFlight: false,
  pendingIds: new Set(),
  pendingRoot: false,
  unsubscribeItems: null,
  unsubscribeRoot: null
};

export const runtime = {
  fbAuth: null,
  fbDb: null,
  currentUser: null,
  authMode: 'login',
  orderCursor: 1,
  lastMonotonicTs: 0,
  lastDeleted: null,
  pendingAddRequest: null,
  duplicateCandidate: null,
  pendingImportData: null,
  highlightItemId: '',
  highlightTimer: null,
  visibleLimit: PAGE_SIZE,
  platformFilter: '',
  curatedUpdatePrompt: false,
  searchDebounceTimer: null,
  matchTargetItemId: '',
  lastDialogOpener: null,
  inflightMetaIds: new Set(),
  enrichTimer: null,
  seedData: {}
};

export function nextTimestamp() {
  runtime.lastMonotonicTs = Math.max(Date.now(), runtime.lastMonotonicTs + 1);
  return runtime.lastMonotonicTs;
}

export function allocateOrder() {
  return runtime.orderCursor++;
}

export function syncOrderCursor() {
  runtime.orderCursor = state.items.reduce((m, i) => Math.max(m, i.o || 0), 0) + 1;
}

export function getOwnerDisplayName() {
  if (runtime.currentUser) {
    if (state.ownerName && state.ownerName.trim()) return state.ownerName.trim();
    if (runtime.currentUser.displayName && runtime.currentUser.displayName.trim())
      return runtime.currentUser.displayName.trim();
    if (runtime.currentUser.email) return runtime.currentUser.email.split('@')[0];
    return 'My';
  }
  return state.ownerName && state.ownerName.trim() ? state.ownerName.trim() : 'Monish';
}
