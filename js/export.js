// ============================================================================
// Pure Formatters, Export, Backup Import Preview & Undoable Replace/Merge
// ============================================================================

import {
  CATEGORIES,
  EDITION_KEY,
  getCategoryName,
  formatPossessiveName,
  normalizeTitleForCompare,
  sortByCuratedOrder,
  generateUuid,
  validateAndSanitizePayload
} from './data.js';
import { state, runtime, nextTimestamp, syncOrderCursor, getOwnerDisplayName } from './state.js';
import { el, showToast, openDialog, closeDialog } from './ui.js';
import { save, seedStarterToWatch, buildCuratedWatchlistItems, activeEditionKey } from './storage.js';
import { render } from './render.js';

export function formatReadableListText(items, ownerName, dateStr) {
  const active = items.filter((i) => !i.deleted);
  const watched = active.filter((i) => i.d);
  const toWatch = active.filter((i) => !i.d);
  const rated = watched.filter((i) => i.r > 0);
  const avg = rated.length ? (rated.reduce((a, b) => a + b.r, 0) / rated.length).toFixed(1) + ' ★' : '—';
  const pct = active.length ? Math.round((watched.length / active.length) * 100) : 0;

  const lines = [
    '============================================================',
    `${formatPossessiveName(ownerName).toUpperCase()} WATCHLIST`,
    `Exported: ${dateStr}`,
    `Summary: ${watched.length} Watched | ${toWatch.length} To Watch | ${active.length} Total (${pct}% Completed)`,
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

    CATEGORIES.forEach((cat) => {
      const catItems = subset.filter((i) => i.c === cat.id).sort(sortByCuratedOrder);
      if (!catItems.length) return;
      lines.push('');
      lines.push(`* ${cat.name} (${catItems.length})`);
      catItems.forEach((item, idx) => {
        const yearPart = item.y ? ` (${item.y})` : '';
        const extra = isWatchedSection
          ? item.r > 0
            ? ` — ${'★'.repeat(item.r)} (${item.r}/5)`
            : ''
          : item.k
            ? ` [Priority #${item.k}]`
            : '';
        const notePart = item.note ? ` [${item.note}]` : '';
        lines.push(`  ${idx + 1}. ${item.t}${yearPart}${extra}${notePart}`);
      });
    });
    lines.push('');
  };

  appendSection('[1] ALREADY WATCHED', watched, true);
  appendSection('[2] TO WATCH', toWatch, false);
  return lines.join('\r\n');
}

export function formatCsvContent(items) {
  const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Category', 'Status', 'Title', 'Year', 'Rating', 'WatchedDate', 'Note', 'PriorityRank']];

  const sorted = items
    .filter((i) => !i.deleted)
    .sort((a, b) => {
      if (a.d !== b.d) return b.d - a.d;
      if (a.c !== b.c) return a.c.localeCompare(b.c);
      return sortByCuratedOrder(a, b);
    });

  sorted.forEach((item) => {
    rows.push([
      getCategoryName(item.c),
      item.d ? 'Already Watched' : 'To Watch',
      item.t,
      item.y || '',
      item.r > 0 ? item.r : '',
      item.watchedAt || '',
      item.note || '',
      item.k || ''
    ]);
  });

  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

export function isIncomingItemExisting(incoming, activeKeys, activeIds) {
  if (activeIds.has(incoming.id)) return true;
  return activeKeys.has(`${incoming.c}|${normalizeTitleForCompare(incoming.t)}`);
}

export function computeImportPreview(currentItems, incomingItems) {
  const currentActive = currentItems.filter((i) => !i.deleted);
  const activeIds = new Set(currentActive.map((i) => i.id));
  const activeKeys = new Set(currentActive.map((i) => `${i.c}|${normalizeTitleForCompare(i.t)}`));
  const validActiveIncoming = incomingItems.filter((i) => !i.deleted);

  let newCount = 0;
  let existingCount = 0;
  validActiveIncoming.forEach((item) => {
    if (isIncomingItemExisting(item, activeKeys, activeIds)) existingCount++;
    else newCount++;
  });
  return { validActiveIncoming, newCount, existingCount };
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

function ownerFileSlug(ownerName) {
  return (
    ownerName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'my'
  );
}

export function downloadReadableList() {
  const today = new Date().toISOString().split('T')[0];
  const ownerName = getOwnerDisplayName();
  const content = formatReadableListText(state.items, ownerName, today);
  triggerFileDownload(
    `${ownerFileSlug(ownerName)}_watchlist_${today}.txt`,
    content,
    'text/plain;charset=utf-8'
  );
  showToast('Downloaded complete watchlist (.txt)');
}

export function exportCSV() {
  const today = new Date().toISOString().split('T')[0];
  const ownerName = getOwnerDisplayName();
  const csvContent = formatCsvContent(state.items);
  triggerFileDownload(
    `${ownerFileSlug(ownerName)}_watchlist_${today}.csv`,
    csvContent,
    'text/csv;charset=utf-8'
  );
  showToast('Downloaded spreadsheet (.csv)');
}

export function exportData() {
  const today = new Date().toISOString().split('T')[0];
  const ownerName = getOwnerDisplayName();
  triggerFileDownload(
    `${ownerFileSlug(ownerName)}_watchlist_${today}.json`,
    JSON.stringify(state, null, 2),
    'application/json;charset=utf-8'
  );
  showToast('Exported JSON backup');
}

export function replaceAllItemsWithTombstones(newItems) {
  const ts = nextTimestamp();
  const newIds = new Set(newItems.map((i) => i.id));
  const tombstones = [];
  const changedIds = [];

  state.items.forEach((old) => {
    if (!newIds.has(old.id)) {
      tombstones.push({ ...old, deleted: true, u: ts });
      changedIds.push(old.id);
    }
  });

  newItems.forEach((item) => {
    item.u = ts;
    item.deleted = Boolean(item.deleted);
    changedIds.push(item.id);
  });

  state.items = [...newItems, ...tombstones];
  syncOrderCursor();
  return changedIds;
}

export function restoreItemsSnapshot(prevItems, toastMsg = 'Restored previous list') {
  const restoredIds = new Set(prevItems.map((i) => i.id));
  const changedIds = [];
  const ts = nextTimestamp();
  const nextItems = prevItems.map((i) => ({ ...i, u: ts }));
  nextItems.forEach((i) => changedIds.push(i.id));

  state.items.forEach((cur) => {
    if (!restoredIds.has(cur.id)) {
      nextItems.push({ ...cur, deleted: true, u: ts });
      changedIds.push(cur.id);
    }
  });

  state.items = nextItems;
  syncOrderCursor();
  save(true, changedIds);
  render();
  showToast(toastMsg);
}

export function openImportPreviewDialog(checked) {
  const { validActiveIncoming, newCount, existingCount } = computeImportPreview(state.items, checked.items);

  runtime.pendingImportData = {
    checked,
    validActiveIncoming,
    newCount,
    existingCount,
    skippedCount: checked.skippedCount
  };

  const statsEl = document.getElementById('importPreviewStats');
  if (statsEl) {
    statsEl.textContent = '';
    [
      [String(validActiveIncoming.length), 'Total Valid Titles'],
      [String(newCount), 'New Titles'],
      [String(existingCount), 'Already in List'],
      [String(checked.skippedCount), 'Skipped Invalid']
    ].forEach(([num, label]) => {
      const box = el('div', 'import-stat');
      box.appendChild(el('span', 'import-stat-num', num));
      box.appendChild(el('span', 'import-stat-label', label));
      statsEl.appendChild(box);
    });
  }

  const mergeBtn = document.getElementById('importMergeBtn');
  if (mergeBtn) mergeBtn.disabled = newCount === 0;
  openDialog('importPreviewDialog');
}

export function confirmImport(mode) {
  if (!runtime.pendingImportData) return;
  const { checked, validActiveIncoming, skippedCount } = runtime.pendingImportData;
  runtime.pendingImportData = null;

  const prevSnapshot = state.items.map((i) => ({ ...i }));
  const ts = nextTimestamp();

  if (mode === 'merge') {
    const currentActive = state.items.filter((i) => !i.deleted);
    const existingIds = new Set(state.items.map((i) => i.id));
    const activeIds = new Set(currentActive.map((i) => i.id));
    const activeKeys = new Set(currentActive.map((i) => `${i.c}|${normalizeTitleForCompare(i.t)}`));
    const addedIds = [];

    validActiveIncoming.forEach((item) => {
      if (isIncomingItemExisting(item, activeKeys, activeIds)) return;
      const clone = { ...item, u: ts, deleted: false };
      if (existingIds.has(clone.id)) clone.id = generateUuid();
      existingIds.add(clone.id);
      activeIds.add(clone.id);
      activeKeys.add(`${clone.c}|${normalizeTitleForCompare(clone.t)}`);
      state.items.push(clone);
      addedIds.push(clone.id);
    });

    syncOrderCursor();
    save(true, addedIds);
    try {
      localStorage.setItem(activeEditionKey(), '1');
    } catch {}
    const updateBanner = document.getElementById('curatedUpdateBanner');
    if (updateBanner) updateBanner.hidden = true;
    render();
    closeDialog('importPreviewDialog');
    closeDialog('backupDialog');
    const extra = skippedCount > 0 ? ` (${skippedCount} invalid skipped)` : '';
    showToast(`Merged ${addedIds.length} new titles${extra}`, () =>
      restoreItemsSnapshot(prevSnapshot, 'Undid import merge')
    );
  } else {
    const changedIds = replaceAllItemsWithTombstones(checked.items);
    save(true, changedIds);
    try {
      localStorage.setItem(activeEditionKey(), '1');
    } catch {}
    const updateBanner = document.getElementById('curatedUpdateBanner');
    if (updateBanner) updateBanner.hidden = true;
    render();
    closeDialog('importPreviewDialog');
    closeDialog('backupDialog');
    const extra = skippedCount > 0 ? ` (${skippedCount} invalid skipped)` : '';
    showToast(`Replaced list with ${validActiveIncoming.length} titles${extra}`, () =>
      restoreItemsSnapshot(prevSnapshot, 'Undid list replace')
    );
  }
}

export function applyCuratedWatchlistNow() {
  const { items } = buildCuratedWatchlistItems(true);
  const existingByKey = new Map();
  state.items
    .filter((i) => !i.deleted)
    .forEach((cur) => {
      existingByKey.set(`${cur.c}|${normalizeTitleForCompare(cur.t)}`, cur);
    });

  const mergedItems = items.map((nextItem) => {
    const prev = existingByKey.get(`${nextItem.c}|${normalizeTitleForCompare(nextItem.t)}`);
    if (!prev) return nextItem;
    const copy = { ...nextItem };
    if (copy.d === 1 && prev.r > 0) copy.r = prev.r;
    if (copy.d === 1 && prev.watchedAt) copy.watchedAt = prev.watchedAt;
    if (prev.meta && !prev.meta.failed) copy.meta = prev.meta;
    return copy;
  });

  const prevSnapshot = state.items.map((i) => ({ ...i }));
  const changedIds = replaceAllItemsWithTombstones(mergedItems);
  save(true, changedIds);
  try {
    localStorage.setItem(EDITION_KEY, '1');
    localStorage.setItem(activeEditionKey(), '1');
  } catch {}
  const updateBanner = document.getElementById('curatedUpdateBanner');
  if (updateBanner) updateBanner.hidden = true;
  closeDialog('importPreviewDialog');
  closeDialog('backupDialog');
  closeDialog('curatedUpdateDialog');
  render();
  showToast('Applied JioHotstar-first watchlist (67 watched, 99 to watch)', () =>
    restoreItemsSnapshot(prevSnapshot, 'Restored previous list')
  );
}

export function previewCuratedUpdate() {
  const { items } = buildCuratedWatchlistItems(true);
  const checked = validateAndSanitizePayload({
    ownerName: 'Monish',
    items
  });
  if (checked.valid) {
    openImportPreviewDialog(checked);
  }
}

export function importData(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      const checked = validateAndSanitizePayload(data);
      if (!checked.valid) {
        showToast('Invalid backup file format.');
        return;
      }
      openImportPreviewDialog(checked);
    } catch {
      showToast('Could not parse backup file.');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

export function resetToDefaults() {
  if (
    confirm(
      'Reset your watchlist back to the starter To-Watch list? Current ratings and edits can be undone right after.'
    )
  ) {
    const prevSnapshot = state.items.map((i) => ({ ...i }));
    const oldItems = [...state.items];
    seedStarterToWatch();
    const newItems = state.items;
    state.items = oldItems;
    const changedIds = replaceAllItemsWithTombstones(newItems);
    save(true, changedIds);
    render();
    closeDialog('backupDialog');
    showToast('Reset to starter To-Watch list', () =>
      restoreItemsSnapshot(prevSnapshot, 'Restored previous list')
    );
  }
}
