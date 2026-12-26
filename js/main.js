// ============================================================================
// Application Entry Point, Actions & Event Delegation
// ============================================================================

import {
  CATEGORIES,
  ALLOWED_CATEGORY_IDS,
  ALLOWED_VIEW_MODES,
  EDITION_KEY,
  PAGE_SIZE,
  loadSeedData,
  makeItem,
  parseItemNote,
  getCategoryName,
  sanitizeTitle,
  sanitizeNote,
  sanitizeWatchedAt,
  todayIsoDate,
  sanitizeMeta,
  normalizeTitleForCompare
} from './data.js';
import { state, cloudSync, runtime, nextTimestamp, allocateOrder } from './state.js';
import {
  el,
  svgIcon,
  showToast,
  openDialog,
  closeDialog,
  getFocusableIn,
  updateAppBranding,
  initTheme,
  toggleTheme,
  applyThemeChoice,
  withViewTransition,
  setHeaderMenuOpen,
  syncAddControlsToViewAndTab,
  updateAddCharCount
} from './ui.js';
import { save, load, purgeLegacyGitHubSync, activeEditionKey } from './storage.js';
import {
  isAnimeCat,
  setMetaSyncHook,
  runMatchSearch,
  openMatchDialog,
  searchQuickAddCatalog
} from './metadata.js';
import { openInsightsDialog } from './insights.js';
import {
  render,
  renderStats,
  updateStarsRowVisuals,
  hoverStars,
  resetStars,
  titleInitial
} from './render.js';
import { flushPendingItems, syncItemMetaOnly } from './sync.js';
import {
  initFirebase,
  openAuthOrAccount,
  finishOnboarding,
  switchAuthMode,
  signInWithGoogle,
  submitEmailAuth,
  resendVerificationEmail,
  refreshVerificationStatus,
  resetUserPassword,
  saveDisplayName,
  signOutUser,
  openDeleteAccountDialog,
  handleDeleteAccountSubmit,
  updateAuthUI,
  retryFirebaseConnection
} from './auth.js';
import {
  downloadReadableList,
  exportCSV,
  exportData,
  confirmImport,
  importData,
  previewCuratedUpdate,
  applyCuratedWatchlistNow,
  resetToDefaults
} from './export.js';

function clearSurprise() {
  const banner = document.getElementById('surpriseBanner');
  if (banner) banner.textContent = '';
}

function setView(v) {
  state.view = v === 1 ? 1 : 0;
  runtime.visibleLimit = PAGE_SIZE;
  clearSurprise();
  syncAddControlsToViewAndTab();
  save(false);
  withViewTransition(render);
}

function setTab(tabId) {
  state.tab = tabId === 'all' || ALLOWED_CATEGORY_IDS.has(tabId) ? tabId : 'all';
  runtime.visibleLimit = PAGE_SIZE;
  clearSurprise();
  syncAddControlsToViewAndTab();
  save(false);
  withViewTransition(render);
}

function setViewMode(mode) {
  const next = ALLOWED_VIEW_MODES.has(mode) ? mode : 'list';
  if (state.viewMode === next) return;
  state.viewMode = next;
  save(true, [], true);
  withViewTransition(render);
}

function openPickCategoryDialog(rawText, status) {
  runtime.pendingAddRequest = { rawText, status };
  const desc = document.getElementById('pickCategoryDesc');
  const btnWrap = document.getElementById('pickCategoryButtons');
  const probe = makeItem('movies', rawText, status, 0, runtime.orderCursor);
  if (desc) desc.textContent = `Which category should “${probe.t}” go into?`;
  if (btnWrap) {
    btnWrap.textContent = '';
    CATEGORIES.forEach((cat) => {
      const btn = el('button', 'btn', cat.name);
      btn.type = 'button';
      btn.dataset.action = 'pick-add-category';
      btn.dataset.category = cat.id;
      btnWrap.appendChild(btn);
    });
  }
  openDialog('pickCategoryDialog');
}

function findDuplicateItem(title, preferredCategory) {
  const targetNorm = normalizeTitleForCompare(title);
  if (!targetNorm) return null;
  const active = state.items.filter((i) => !i.deleted);
  const exactCatMatch = active.find(
    (i) => i.c === preferredCategory && normalizeTitleForCompare(i.t) === targetNorm
  );
  if (exactCatMatch) return exactCatMatch;
  return active.find((i) => normalizeTitleForCompare(i.t) === targetNorm) || null;
}

function openExistingItem(item) {
  if (!item) return;
  const searchInput = document.getElementById('searchInput');
  if (searchInput && searchInput.value) searchInput.value = '';
  state.tab = item.c;
  state.view = item.d ? 1 : 0;
  runtime.highlightItemId = item.id;
  clearTimeout(runtime.highlightTimer);
  runtime.highlightTimer = setTimeout(() => {
    runtime.highlightItemId = '';
    const elCard = document.querySelector(`.card[data-item-id="${item.id}"]`);
    if (elCard) elCard.classList.remove('is-highlight');
  }, 2400);
  syncAddControlsToViewAndTab();
  save(false);
  render();
  const card = document.querySelector(`.card[data-item-id="${item.id}"]`);
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function performAddItem(rawText, targetCategory, targetStatus, allowDuplicate = false, presetMeta = null) {
  const probe = makeItem(targetCategory, rawText, targetStatus, 0, allocateOrder());
  if (!probe.t) return false;
  if (presetMeta) probe.meta = presetMeta;

  if (!allowDuplicate) {
    const existing = findDuplicateItem(probe.t, targetCategory);
    if (existing) {
      runtime.duplicateCandidate = { rawText, targetCategory, targetStatus, presetMeta, existing };
      const msgEl = document.getElementById('duplicateMessage');
      if (msgEl) {
        const listLabel = existing.d ? 'Already Watched' : 'To Watch';
        msgEl.textContent = `“${existing.t}” is already in ${getCategoryName(existing.c)} (${listLabel}).`;
      }
      openDialog('duplicateDialog');
      return false;
    }
  }

  probe.u = nextTimestamp();
  state.items.push(probe);
  const input = document.getElementById('addInput');
  if (input) {
    input.value = '';
    updateAddCharCount();
  }
  save(true, [probe.id]);
  render();
  showToast(`Added “${probe.t}” to ${getCategoryName(targetCategory)}`);
  return true;
}

function addItem() {
  const input = document.getElementById('addInput');
  const val = sanitizeTitle(input.value);
  if (!val) return;

  const catSel = document.getElementById('addCategorySelect');
  const statusSel = document.getElementById('addStatusSelect');
  const targetStatus = statusSel && statusSel.value === '1' ? 1 : 0;
  const selectedCat = catSel ? catSel.value : '';

  if (!selectedCat || !ALLOWED_CATEGORY_IDS.has(selectedCat)) {
    openPickCategoryDialog(val, targetStatus);
    return;
  }

  performAddItem(val, selectedCat, targetStatus, false);
}

let quickAddTimer = null;
let quickAddMatches = [];

function openQuickAddDialog() {
  const inp = document.getElementById('quickAddInput');
  const cat = document.getElementById('quickAddCategory');
  const st = document.getElementById('quickAddStatus');
  const res = document.getElementById('quickAddResults');
  if (inp) inp.value = '';
  if (cat) cat.value = state.tab === 'all' ? '' : state.tab;
  if (st) st.value = state.view === 1 ? '1' : '0';
  quickAddMatches = [];
  if (res) {
    res.textContent = '';
    res.appendChild(
      el(
        'p',
        'dialog-desc compact',
        'Type to search live poster matches (Jikan for anime, TMDB proxy if configured), or pick a category above to save manually.'
      )
    );
  }
  openDialog('quickAddDialog');
}

async function runQuickAddLookup(query) {
  const res = document.getElementById('quickAddResults');
  if (!res) return;
  const clean = sanitizeTitle(query);
  if (!clean) {
    quickAddMatches = [];
    res.textContent = '';
    return;
  }
  if (navigator.onLine === false) {
    res.textContent = '';
    res.appendChild(el('p', 'dialog-desc compact', 'Offline — pick a category above and click Save Title.'));
    return;
  }
  res.textContent = '';
  res.appendChild(el('p', 'dialog-desc compact', 'Looking up matches…'));
  const prefCat = document.getElementById('quickAddCategory')?.value || '';
  const list = await searchQuickAddCatalog(clean, prefCat);
  if (sanitizeTitle(document.getElementById('quickAddInput')?.value || '') !== clean) return;
  quickAddMatches = list;
  res.textContent = '';
  if (!list.length) {
    res.appendChild(
      el('p', 'dialog-desc compact', 'No live matches found. Pick a category above to save it directly.')
    );
    return;
  }
  list.forEach((m, idx) => {
    const btn = el('button', 'match-row');
    btn.type = 'button';
    btn.dataset.action = 'pick-quick-add';
    btn.dataset.index = String(idx);
    const img = document.createElement('img');
    if (m.meta.poster) img.src = m.meta.poster;
    img.alt = '';
    const info = el('div', 'match-row-info');
    info.appendChild(el('div', 'match-row-title', m.title));
    const subParts = [
      getCategoryName(m.category),
      m.year,
      m.meta.runtime,
      m.meta.score ? `★ ${m.meta.score}` : ''
    ]
      .filter(Boolean)
      .join(' · ');
    info.appendChild(el('div', 'match-row-meta', subParts));
    btn.append(img, info);
    res.appendChild(btn);
  });
}

function submitManualQuickAdd() {
  const inp = document.getElementById('quickAddInput');
  const raw = sanitizeTitle(inp?.value || '');
  if (!raw) {
    inp?.focus();
    return;
  }
  const cat = document.getElementById('quickAddCategory')?.value || '';
  const status = document.getElementById('quickAddStatus')?.value === '1' ? 1 : 0;
  closeDialog('quickAddDialog');
  if (!cat || !ALLOWED_CATEGORY_IDS.has(cat)) {
    openPickCategoryDialog(raw, status);
    return;
  }
  performAddItem(raw, cat, status, false);
}

let activeDetailItemId = '';

function updateDetailDeepLink(itemId) {
  try {
    const url = new URL(window.location.href);
    if (itemId) url.searchParams.set('item', itemId);
    else url.searchParams.delete('item');
    window.history.replaceState(null, '', url.toString());
  } catch {}
}

function renderDetailSheet(itemId) {
  const item = state.items.find((x) => x.id === itemId && !x.deleted);
  if (!item) return;
  activeDetailItemId = item.id;

  document.getElementById('detailSheetTitle').textContent = item.t;
  const hero = document.getElementById('detailSheetHero');
  hero.textContent = '';

  const mediaWrap = el('div', 'sheet-poster-box');
  mediaWrap.dataset.cat = item.c;
  const metaObj = item.meta && !item.meta.failed ? item.meta : null;
  if (metaObj && metaObj.poster) {
    const img = document.createElement('img');
    img.src = metaObj.poster;
    img.alt = '';
    img.className = 'sheet-poster-img';
    mediaWrap.appendChild(img);
  } else {
    const tile = el('div', 'poster-tile');
    tile.setAttribute('aria-hidden', 'true');
    tile.dataset.initial = titleInitial(item.t);
    mediaWrap.appendChild(tile);
  }

  const info = el('div', 'sheet-info');
  const metaParts = [getCategoryName(item.c)];
  if (item.y) metaParts.push(item.y);
  if (metaObj && metaObj.runtime) metaParts.push(metaObj.runtime);
  if (metaObj && metaObj.score > 0) metaParts.push(`★ ${metaObj.score}/10`);
  info.appendChild(el('p', 'sheet-meta', metaParts.join(' · ')));

  const parsedNote = parseItemNote(item.note);
  if (parsedNote.platforms.length || parsedNote.detail) {
    const noteWrap = el('div', 'sheet-genres');
    parsedNote.platforms.forEach((p) => {
      noteWrap.appendChild(el('span', 'meta-chip meta-chip-platform', parsedNote.unconfirmed ? `${p} †` : p));
    });
    if (parsedNote.detail) {
      noteWrap.appendChild(el('span', 'meta-chip meta-chip-note', parsedNote.detail));
    }
    info.appendChild(noteWrap);
  }
  if (metaObj && Array.isArray(metaObj.genres) && metaObj.genres.length) {
    const genresRow = el('div', 'sheet-genres');
    metaObj.genres.forEach((g) => genresRow.appendChild(el('span', 'meta-chip', g)));
    info.appendChild(genresRow);
  }
  if (metaObj && metaObj.overview) {
    info.appendChild(el('p', 'sheet-overview', metaObj.overview));
  }
  hero.append(mediaWrap, info);

  const watchBtn = document.getElementById('detailWatchBtn');
  if (watchBtn) {
    watchBtn.textContent = item.d ? 'Move to To Watch' : 'Mark watched';
  }
  const trailerLink = document.getElementById('detailTrailerLink');
  if (trailerLink) {
    const q = encodeURIComponent(`${item.t} ${item.y || ''} trailer`.trim());
    trailerLink.href = `https://www.youtube.com/results?search_query=${q}`;
  }
  const fixBtn = document.getElementById('detailFixMatchBtn');
  if (fixBtn) fixBtn.dataset.id = item.id;
  const delBtn = document.getElementById('detailDeleteBtn');
  if (delBtn) delBtn.dataset.id = item.id;

  const ratingRow = document.getElementById('detailRatingRow');
  if (ratingRow) {
    ratingRow.textContent = '';
    ratingRow.hidden = !item.d;
    if (item.d) {
      ratingRow.appendChild(el('span', 'sheet-rate-label', 'Your rating'));
      const stars = el('div', 'stars');
      stars.setAttribute('role', 'radiogroup');
      stars.setAttribute('aria-label', `Rate ${item.t}`);
      const focusTarget = item.r > 0 ? item.r : 1;
      for (let s = 1; s <= 5; s++) {
        const star = el('button', `star${s <= item.r ? ' active' : ''}`);
        star.type = 'button';
        star.setAttribute('role', 'radio');
        star.setAttribute('aria-checked', String(s === item.r));
        star.setAttribute('aria-label', `Rate ${s} of 5`);
        star.tabIndex = s === focusTarget ? 0 : -1;
        star.dataset.action = 'rate-item';
        star.dataset.id = item.id;
        star.dataset.score = String(s);
        star.appendChild(svgIcon('ic-star'));
        stars.appendChild(star);
      }
      ratingRow.appendChild(stars);
    }
  }

  const watchedAtEl = document.getElementById('detailWatchedAtInput');
  if (watchedAtEl) {
    watchedAtEl.disabled = !item.d;
    watchedAtEl.value = item.watchedAt || '';
  }
  const noteEl = document.getElementById('detailNoteInput');
  if (noteEl) noteEl.value = item.note || '';
}

function openDetailSheet(itemId) {
  const item = state.items.find((x) => x.id === itemId && !x.deleted);
  if (!item) return;
  renderDetailSheet(item.id);
  updateDetailDeepLink(item.id);
  openDialog('detailSheet');
}

function saveDetailFields() {
  const item = state.items.find((x) => x.id === activeDetailItemId && !x.deleted);
  if (!item) return;
  const noteEl = document.getElementById('detailNoteInput');
  const dateEl = document.getElementById('detailWatchedAtInput');
  item.note = sanitizeNote(noteEl?.value || '');
  if (item.d) {
    item.watchedAt = sanitizeWatchedAt(dateEl?.value || '');
  }
  item.u = nextTimestamp();
  save(true, [item.id]);
  render();
  showToast(`Saved details for “${item.t}”`);
}

function drawSurprisePick() {
  const catSel = document.getElementById('surpriseCategorySelect');
  const lenSel = document.getElementById('surpriseLengthSelect');
  const body = document.getElementById('surpriseRevealBody');
  if (!body) return;
  body.textContent = '';

  const catFilter = catSel ? catSel.value : state.tab;
  const lenFilter = lenSel ? lenSel.value : 'any';
  const quickCats = new Set(['movies', 'animem']);
  const seriesCats = new Set(['anime', 'web', 'kdrama', 'mseries']);

  const pool = state.items.filter((i) => {
    if (i.deleted || i.d) return false;
    if (catFilter !== 'all' && i.c !== catFilter) return false;
    if (lenFilter === 'quick' && !quickCats.has(i.c)) return false;
    if (lenFilter === 'series' && !seriesCats.has(i.c)) return false;
    return true;
  });

  if (!pool.length) {
    body.appendChild(
      el(
        'p',
        'dialog-desc compact',
        'No matching To-Watch titles for these filters. Try broadening your selection.'
      )
    );
    return;
  }

  const pick = pool[Math.floor(Math.random() * pool.length)];
  const metaObj = pick.meta && !pick.meta.failed ? pick.meta : null;

  const card = el('div', 'surprise-reveal-card');
  if (metaObj && metaObj.poster) {
    const img = document.createElement('img');
    img.src = metaObj.poster;
    img.alt = '';
    img.className = 'surprise-reveal-poster';
    card.appendChild(img);
  }
  const copy = el('div', 'surprise-reveal-info');
  copy.appendChild(
    el('div', 'surprise-meta', getCategoryName(pick.c) + (pick.k && pick.k <= 10 ? ` · #${pick.k}` : ''))
  );
  copy.appendChild(el('h4', 'surprise-title', pick.t));
  const sub = [pick.y, metaObj?.runtime, metaObj?.score ? `★ ${metaObj.score}` : '']
    .filter(Boolean)
    .join(' · ');
  if (sub) copy.appendChild(el('p', 'dialog-desc compact', sub));
  if (metaObj?.overview) copy.appendChild(el('p', 'card-overview', metaObj.overview));

  const actions = el('div', 'surprise-actions');
  const watchBtn = el('button', 'btn btn-primary', 'Mark watched');
  watchBtn.type = 'button';
  watchBtn.dataset.action = 'surprise-mark-watched';
  watchBtn.dataset.id = pick.id;

  const detailBtn = el('button', 'btn', 'Details');
  detailBtn.type = 'button';
  detailBtn.dataset.action = 'open-detail';
  detailBtn.dataset.id = pick.id;

  const trailerLink = el('a', 'btn', 'Trailer');
  trailerLink.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${pick.t} ${pick.y || ''} trailer`.trim())}`;
  trailerLink.target = '_blank';
  trailerLink.rel = 'noopener noreferrer';

  actions.append(watchBtn, detailBtn, trailerLink);
  copy.appendChild(actions);
  card.appendChild(copy);
  body.appendChild(card);
}

function surprise() {
  const catSel = document.getElementById('surpriseCategorySelect');
  if (catSel) catSel.value = state.tab;
  drawSurprisePick();
  openDialog('surpriseDialog');
}

let cardMenuOpener = null;
let cardMenuOpenedAt = 0;

function closeCardMenu(restoreFocus = false) {
  const menu = document.getElementById('cardMenu');
  if (!menu) return;
  if (!menu.hidden) menu.hidden = true;
  if (cardMenuOpener) {
    cardMenuOpener.setAttribute('aria-expanded', 'false');
    if (restoreFocus && document.contains(cardMenuOpener)) cardMenuOpener.focus();
  }
  cardMenuOpener = null;
}

function openCardMenu(itemId, triggerEl) {
  const menu = document.getElementById('cardMenu');
  const item = state.items.find((x) => x.id === itemId && !x.deleted);
  if (!menu || !item || !triggerEl) return;

  if (cardMenuOpener === triggerEl && !menu.hidden) {
    closeCardMenu(false);
    return;
  }
  closeCardMenu(false);

  const detailsBtn = document.getElementById('cardMenuDetails');
  const trailerLink = document.getElementById('cardMenuTrailer');
  const fixBtn = document.getElementById('cardMenuFix');
  const delBtn = document.getElementById('cardMenuDelete');
  const trailerQuery = encodeURIComponent(`${item.t} ${item.y ? item.y.substring(0, 4) : ''} trailer`.trim());
  if (detailsBtn) detailsBtn.dataset.id = item.id;
  if (trailerLink) {
    trailerLink.href = `https://www.youtube.com/results?search_query=${trailerQuery}`;
    trailerLink.setAttribute('aria-label', `Watch trailer for ${item.t}`);
  }
  if (fixBtn) fixBtn.dataset.id = item.id;
  if (delBtn) delBtn.dataset.id = item.id;

  cardMenuOpener = triggerEl;
  cardMenuOpenedAt = Date.now();
  triggerEl.setAttribute('aria-expanded', 'true');
  menu.hidden = false;

  const rect = triggerEl.getBoundingClientRect();
  const menuWidth = menu.offsetWidth || 196;
  const menuHeight = menu.offsetHeight || 168;
  const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));
  const top =
    rect.bottom + menuHeight + 8 > window.innerHeight
      ? Math.max(8, rect.top - menuHeight - 6)
      : rect.bottom + 6;
  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${Math.round(top)}px`;

  const firstItem = menu.querySelector('[role="menuitem"]');
  if (firstItem) firstItem.focus({ preventScroll: true });
}

function toggleWatched(id) {
  const item = state.items.find((x) => x.id === id && !x.deleted);
  if (!item) return;
  const prevD = item.d;
  const prevR = item.r;
  const prevDate = item.watchedAt || '';
  item.d = prevD ? 0 : 1;
  if (!item.d) {
    item.r = 0;
    item.watchedAt = '';
  } else if (!item.watchedAt) {
    item.watchedAt = todayIsoDate();
  }
  item.u = nextTimestamp();

  clearSurprise();
  save(true, [item.id]);
  render();
  if (document.getElementById('detailSheet')?.open && activeDetailItemId === item.id) {
    renderDetailSheet(item.id);
  }

  const verb = item.d ? 'Marked watched' : 'Moved to To Watch';
  const rateCtx = item.d ? { id: item.id, onRate: (s) => setRating(item.id, s) } : null;
  showToast(
    `${verb}: “${item.t}”`,
    () => {
      const cur = state.items.find((x) => x.id === id && !x.deleted);
      if (!cur) return;
      cur.d = prevD;
      cur.r = prevR;
      cur.watchedAt = prevDate;
      cur.u = nextTimestamp();
      save(true, [cur.id]);
      render();
      if (document.getElementById('detailSheet')?.open && activeDetailItemId === cur.id) {
        renderDetailSheet(cur.id);
      }
    },
    rateCtx
  );
}

function setRating(id, rating) {
  const item = state.items.find((x) => x.id === id && !x.deleted);
  if (!item) return;
  const clamped = Math.min(5, Math.max(0, Number.parseInt(rating, 10) || 0));
  item.r = item.r === clamped ? 0 : clamped;
  item.u = nextTimestamp();
  save(true, [item.id]);

  if (document.getElementById('detailSheet')?.open && activeDetailItemId === item.id) {
    renderDetailSheet(item.id);
  }
  if (document.getElementById('sortSelect')?.value === 'r-desc') {
    render();
    return;
  }
  const activeItems = state.items.filter((i) => !i.deleted);
  renderStats(
    activeItems,
    activeItems.filter((i) => i.d)
  );
  const row = document.querySelector(`.card[data-item-id="${id}"] .stars`);
  if (row) {
    row.dataset.rating = String(item.r);
    updateStarsRowVisuals(row, item.r, item.r);
  }
}

function deleteItem(id) {
  const index = state.items.findIndex((x) => x.id === id && !x.deleted);
  if (index === -1) return;
  const target = state.items[index];
  const prevSnapshot = { ...target };

  target.deleted = true;
  target.u = nextTimestamp();
  runtime.lastDeleted = { id: target.id, prev: prevSnapshot, index };

  save(true, [target.id]);
  render();

  showToast(`Removed “${prevSnapshot.t}”`, () => {
    if (!runtime.lastDeleted) return;
    const { id: restoreId, prev } = runtime.lastDeleted;
    runtime.lastDeleted = null;
    const existing = state.items.find((x) => x.id === restoreId);
    if (existing) {
      existing.deleted = false;
      existing.u = nextTimestamp();
    } else {
      prev.deleted = false;
      prev.u = nextTimestamp();
      state.items.splice(Math.min(index, state.items.length), 0, prev);
    }
    save(true, [restoreId]);
    render();
    showToast(`Restored “${prev.t}”`);
  });
}

function clearSearch() {
  const input = document.getElementById('searchInput');
  input.value = '';
  const pf = document.getElementById('platformFilter');
  if (pf) pf.value = '';
  runtime.platformFilter = '';
  render();
  input.focus();
}

function handleActionClick(e) {
  const menuWrap = document.getElementById('headerMenuWrap');
  const menuEl = document.getElementById('headerMenu');
  if (menuEl && !menuEl.hidden && menuWrap && !menuWrap.contains(e.target)) {
    setHeaderMenuOpen(false);
  }

  const cardMenuWrap = document.getElementById('cardMenu');
  if (
    cardMenuWrap &&
    !cardMenuWrap.hidden &&
    !cardMenuWrap.contains(e.target) &&
    !e.target.closest('.card-more-btn')
  ) {
    closeCardMenu(false);
  }

  const target = e.target.closest('[data-action]');
  if (!target) return;

  if (target.closest('#headerMenu') && target.dataset.action !== 'toggle-header-menu') {
    setHeaderMenuOpen(false);
    document.getElementById('headerMenuBtn')?.focus({ preventScroll: true });
  }
  if (target.closest('#cardMenu')) {
    closeCardMenu(false);
  }

  switch (target.dataset.action) {
    case 'toggle-card-menu':
      openCardMenu(target.dataset.id, target);
      break;
    case 'toggle-header-menu': {
      const isOpen = menuEl && !menuEl.hidden;
      setHeaderMenuOpen(!isOpen);
      break;
    }
    case 'mobile-focus-search': {
      const sInp = document.getElementById('searchInput');
      if (sInp) {
        sInp.scrollIntoView({ behavior: 'smooth', block: 'center' });
        sInp.focus();
      }
      break;
    }
    case 'mobile-open-add':
    case 'open-quick-add':
      openQuickAddDialog();
      break;
    case 'quick-add-manual':
      submitManualQuickAdd();
      break;
    case 'pick-quick-add': {
      const idx = Number(target.dataset.index);
      const picked = quickAddMatches[idx];
      if (picked) {
        const status = document.getElementById('quickAddStatus')?.value === '1' ? 1 : 0;
        const cat = picked.category || document.getElementById('quickAddCategory')?.value || 'movies';
        closeDialog('quickAddDialog');
        const label = picked.year ? `${picked.title} (${picked.year})` : picked.title;
        performAddItem(label, cat, status, false, picked.meta);
      }
      break;
    }
    case 'open-detail':
      closeDialog('surpriseDialog');
      openDetailSheet(target.dataset.id);
      break;
    case 'detail-toggle-watched':
      if (activeDetailItemId) toggleWatched(activeDetailItemId);
      break;
    case 'save-detail-fields':
      saveDetailFields();
      break;
    case 'draw-surprise':
      drawSurprisePick();
      break;
    case 'surprise-mark-watched':
      closeDialog('surpriseDialog');
      toggleWatched(target.dataset.id);
      break;
    case 'onboard-pick-list': {
      runtime.onboardingChoice = target.dataset.choice || 'starter';
      document.getElementById('onboardingStep1').hidden = true;
      document.getElementById('onboardingStep2').hidden = false;
      document.getElementById('onboardingStepLabel').textContent = 'Step 2 of 3 · Default layout';
      document.querySelector('#onboardingStep2 button')?.focus();
      break;
    }
    case 'onboard-pick-view': {
      setViewMode(target.dataset.mode || 'list');
      document.getElementById('onboardingStep2').hidden = true;
      document.getElementById('onboardingStep3').hidden = false;
      document.getElementById('onboardingStepLabel').textContent = 'Step 3 of 3 · Theme';
      document.querySelector('#onboardingStep3 button')?.focus();
      break;
    }
    case 'onboard-pick-theme': {
      applyThemeChoice(target.dataset.themeChoice || 'system');
      document.getElementById('onboardingStep3').hidden = true;
      document.getElementById('onboardingStep1').hidden = false;
      document.getElementById('onboardingStepLabel').textContent = 'Step 1 of 3 · Choose your starting list';
      finishOnboarding(runtime.onboardingChoice || 'starter');
      break;
    }
    case 'surprise':
      surprise();
      break;
    case 'download-txt':
      downloadReadableList();
      break;
    case 'download-csv':
      exportCSV();
      break;
    case 'download-json':
      exportData();
      break;
    case 'trigger-import':
      document.getElementById('fileInput').click();
      break;
    case 'reset-defaults':
      resetToDefaults();
      break;
    case 'load-curated-watchlist':
      closeDialog('curatedUpdateDialog');
      previewCuratedUpdate();
      break;
    case 'apply-curated-watchlist':
      applyCuratedWatchlistNow();
      break;
    case 'dismiss-curated-update': {
      try {
        localStorage.setItem(EDITION_KEY, '1');
        localStorage.setItem(activeEditionKey(), '1');
      } catch {}
      const banner = document.getElementById('curatedUpdateBanner');
      if (banner) banner.hidden = true;
      closeDialog('curatedUpdateDialog');
      break;
    }
    case 'open-auth':
      openAuthOrAccount();
      break;
    case 'open-backup':
      openDialog('backupDialog');
      break;
    case 'open-privacy':
      openDialog('privacyDialog');
      break;
    case 'open-insights':
      openInsightsDialog();
      break;
    case 'open-shortcuts':
      openDialog('shortcutsDialog');
      break;
    case 'toggle-theme':
      toggleTheme();
      break;
    case 'theme-system':
      applyThemeChoice('system');
      showToast('Theme matches system preference');
      break;
    case 'set-view':
      setView(Number(target.dataset.view));
      break;
    case 'set-tab':
      setTab(target.dataset.tab);
      break;
    case 'set-view-mode':
      setViewMode(target.dataset.mode);
      break;
    case 'clear-surprise':
      clearSurprise();
      break;
    case 'clear-search':
      clearSearch();
      break;
    case 'add-item':
      addItem();
      break;
    case 'focus-add': {
      const inp = document.getElementById('addInput');
      if (inp) {
        inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
        inp.focus();
      }
      break;
    }
    case 'load-more':
      runtime.visibleLimit += PAGE_SIZE;
      render();
      break;
    case 'fix-match':
      openMatchDialog(target.dataset.id);
      break;
    case 'pick-match': {
      const item = state.items.find((x) => x.id === runtime.matchTargetItemId && !x.deleted);
      if (item && target.dataset.meta) {
        try {
          const parsedMeta = sanitizeMeta(JSON.parse(target.dataset.meta));
          if (parsedMeta) {
            item.meta = parsedMeta;
            save(false);
            syncItemMetaOnly(item);
            render();
            showToast(`Updated match for “${item.t}”`);
          }
        } catch {}
      }
      closeDialog('matchDialog');
      break;
    }
    case 'clear-match': {
      const item = state.items.find((x) => x.id === runtime.matchTargetItemId && !x.deleted);
      if (item) {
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
        syncItemMetaOnly(item);
        render();
        showToast(`Reset poster to typographic tile for “${item.t}”`);
      }
      closeDialog('matchDialog');
      break;
    }
    case 'toggle-watched':
      toggleWatched(target.dataset.id);
      break;
    case 'rate-item':
      setRating(target.dataset.id, Number(target.dataset.score));
      break;
    case 'delete-item':
      if (document.getElementById('detailSheet')?.open && activeDetailItemId === target.dataset.id) {
        closeDialog('detailSheet');
      }
      deleteItem(target.dataset.id);
      break;
    case 'jump-match':
      state.tab = target.dataset.tab || 'all';
      state.view = Number(target.dataset.view) === 1 ? 1 : 0;
      save(false);
      render();
      break;
    case 'close-dialog':
      closeDialog(target.dataset.dialog);
      break;
    case 'google-signin':
      signInWithGoogle();
      break;
    case 'auth-mode':
      switchAuthMode(target.dataset.mode);
      break;
    case 'toggle-password': {
      const pwEl = document.getElementById(target.dataset.target);
      if (pwEl) pwEl.type = pwEl.type === 'password' ? 'text' : 'password';
      break;
    }
    case 'reset-password':
      resetUserPassword();
      break;
    case 'save-display-name':
      saveDisplayName();
      break;
    case 'account-open-backup':
      closeDialog('accountDialog');
      openDialog('backupDialog');
      break;
    case 'sign-out':
      signOutUser();
      break;
    case 'open-delete-account':
      openDeleteAccountDialog();
      break;
    case 'finish-onboarding':
      finishOnboarding(target.dataset.choice);
      break;
    case 'resend-verification':
      resendVerificationEmail();
      break;
    case 'refresh-verification':
      refreshVerificationStatus();
      break;
    case 'retry-sync':
      flushPendingItems();
      break;
    case 'retry-firebase':
      retryFirebaseConnection();
      break;
    case 'pick-add-category': {
      const cat = target.dataset.category;
      const req = runtime.pendingAddRequest;
      runtime.pendingAddRequest = null;
      closeDialog('pickCategoryDialog');
      if (req && cat && ALLOWED_CATEGORY_IDS.has(cat)) {
        const catSel = document.getElementById('addCategorySelect');
        if (catSel) catSel.value = cat;
        performAddItem(req.rawText, cat, req.status, false);
      }
      break;
    }
    case 'open-existing-duplicate': {
      const cand = runtime.duplicateCandidate;
      runtime.duplicateCandidate = null;
      closeDialog('duplicateDialog');
      if (cand && cand.existing) openExistingItem(cand.existing);
      break;
    }
    case 'confirm-duplicate-add': {
      const cand = runtime.duplicateCandidate;
      runtime.duplicateCandidate = null;
      closeDialog('duplicateDialog');
      if (cand)
        performAddItem(cand.rawText, cand.targetCategory, cand.targetStatus, true, cand.presetMeta || null);
      break;
    }
    case 'confirm-import':
      confirmImport(target.dataset.mode === 'merge' ? 'merge' : 'replace');
      break;
    default:
      break;
  }
}

function bindEvents() {
  document.addEventListener('click', handleActionClick);

  const itemsList = document.getElementById('itemsList');
  itemsList.addEventListener('mouseover', (e) => {
    const star = e.target.closest('.star[data-score]');
    if (!star) return;
    const row = star.closest('.stars');
    if (row) hoverStars(row, Number(star.dataset.score));
  });
  itemsList.addEventListener('mouseout', (e) => {
    const row = e.target.closest('.stars');
    if (!row) return;
    if (e.relatedTarget && row.contains(e.relatedTarget)) return;
    resetStars(row, Number(row.dataset.rating || 0));
  });

  const searchInputEl = document.getElementById('searchInput');
  searchInputEl.addEventListener('input', () => {
    clearTimeout(runtime.searchDebounceTimer);
    runtime.searchDebounceTimer = setTimeout(() => {
      runtime.visibleLimit = PAGE_SIZE;
      render();
    }, 140);
  });
  document.getElementById('sortSelect').addEventListener('change', () => {
    runtime.visibleLimit = PAGE_SIZE;
    render();
  });
  const platformFilterEl = document.getElementById('platformFilter');
  if (platformFilterEl) {
    platformFilterEl.addEventListener('change', () => {
      runtime.platformFilter = platformFilterEl.value;
      runtime.visibleLimit = PAGE_SIZE;
      render();
    });
  }
  const addInputEl = document.getElementById('addInput');
  addInputEl.addEventListener('input', updateAddCharCount);
  addInputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addItem();
  });
  document.getElementById('fileInput').addEventListener('change', importData);
  document.getElementById('authForm').addEventListener('submit', submitEmailAuth);
  document.getElementById('deleteAccountForm').addEventListener('submit', handleDeleteAccountSubmit);

  const matchForm = document.getElementById('matchSearchForm');
  if (matchForm) {
    matchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const qVal = document.getElementById('matchQueryInput')?.value || '';
      runMatchSearch(qVal);
    });
  }

  itemsList.addEventListener('keydown', (e) => {
    const star = e.target.closest('.star[role="radio"]');
    if (!star) return;
    const row = star.closest('.stars');
    if (!row) return;
    const curScore = Number(star.dataset.score || 1);
    let nextScore = 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') nextScore = Math.min(5, curScore + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') nextScore = Math.max(1, curScore - 1);
    else if (e.key === 'Home') nextScore = 1;
    else if (e.key === 'End') nextScore = 5;
    if (nextScore) {
      e.preventDefault();
      const targetBtn = row.querySelector(`.star[data-score="${nextScore}"]`);
      if (targetBtn) targetBtn.focus();
      setRating(row.dataset.id, nextScore);
    }
  });

  const statusTablist = document.querySelector('.segmented[role="tablist"]');
  if (statusTablist) {
    statusTablist.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const nextView = state.view === 0 ? 1 : 0;
        setView(nextView);
        const btn = document.getElementById(nextView === 1 ? 'viewWatched' : 'viewToWatch');
        if (btn) btn.focus();
      }
    });
  }

  [
    'authDialog',
    'accountDialog',
    'deleteAccountDialog',
    'privacyDialog',
    'onboardingDialog',
    'backupDialog',
    'pickCategoryDialog',
    'duplicateDialog',
    'importPreviewDialog',
    'matchDialog',
    'quickAddDialog',
    'detailSheet',
    'surpriseDialog',
    'shortcutsDialog',
    'insightsDialog',
    'curatedUpdateDialog'
  ].forEach((id) => {
    const dlg = document.getElementById(id);
    if (dlg) {
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
      dlg.addEventListener('close', () => {
        if (id === 'detailSheet') {
          activeDetailItemId = '';
          updateDetailDeepLink('');
        }
        const opener = runtime.lastDialogOpener;
        if (opener && document.contains(opener)) {
          if (opener.offsetParent !== null) {
            opener.focus();
          } else if (opener.closest('#headerMenu')) {
            document.getElementById('headerMenuBtn')?.focus();
          }
        }
        runtime.lastDialogOpener = null;
      });
      dlg.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab') return;
        const focusables = getFocusableIn(dlg);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      });
    }
  });

  let lastShortcutG = 0;

  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    const isInput = tag === 'input' || tag === 'textarea' || tag === 'select';
    const searchInput = document.getElementById('searchInput');

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openQuickAddDialog();
      return;
    }

    if (!isInput && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === '?') {
        e.preventDefault();
        openDialog('shortcutsDialog');
        return;
      }
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        openQuickAddDialog();
        return;
      }
      if (e.key.toLowerCase() === 'g') {
        lastShortcutG = Date.now();
        return;
      }
      if (Date.now() - lastShortcutG < 750) {
        if (e.key.toLowerCase() === 't') {
          e.preventDefault();
          lastShortcutG = 0;
          setView(0);
          return;
        }
        if (e.key.toLowerCase() === 'w') {
          e.preventDefault();
          lastShortcutG = 0;
          setView(1);
          return;
        }
      }
    }

    if (e.key === '/' && !isInput) {
      e.preventDefault();
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      }
    } else if (e.key === 'Escape') {
      const cardMenu = document.getElementById('cardMenu');
      const menuEl = document.getElementById('headerMenu');
      if (cardMenu && !cardMenu.hidden) {
        closeCardMenu(true);
      } else if (menuEl && !menuEl.hidden) {
        setHeaderMenuOpen(false);
        document.getElementById('headerMenuBtn')?.focus();
      } else if (document.activeElement === searchInput && searchInput.value) {
        clearSearch();
      }
    }
  });

  const cardMenu = document.getElementById('cardMenu');
  if (cardMenu) {
    cardMenu.addEventListener('keydown', (e) => {
      const items = Array.from(cardMenu.querySelectorAll('[role="menuitem"]'));
      if (!items.length) return;
      const idx = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        items[(idx + 1) % items.length].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length].focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1].focus();
      }
    });
  }

  const quickInp = document.getElementById('quickAddInput');
  if (quickInp) {
    quickInp.addEventListener('input', () => {
      clearTimeout(quickAddTimer);
      quickAddTimer = setTimeout(() => runQuickAddLookup(quickInp.value), 260);
    });
    quickInp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitManualQuickAdd();
      }
    });
  }

  document.getElementById('surpriseCategorySelect')?.addEventListener('change', drawSurprisePick);
  document.getElementById('surpriseLengthSelect')?.addEventListener('change', drawSurprisePick);

  // Open detail sheet when tapping card surface (poster, title, meta)
  itemsList.addEventListener('click', (e) => {
    if (e.target.closest('button, a, input, select, .stars')) return;
    const card = e.target.closest('.card[data-item-id]');
    if (card) openDetailSheet(card.dataset.itemId);
  });

  // Swipe-down to dismiss mobile detail sheet
  const sheetPanel = document.getElementById('detailSheetPanel');
  if (sheetPanel) {
    let sheetStartY = 0;
    sheetPanel.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || e.target.closest('button, a, input, textarea, select')) return;
      sheetStartY = e.clientY;
    });
    sheetPanel.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'touch' || !sheetStartY) return;
      const dy = e.clientY - sheetStartY;
      sheetStartY = 0;
      if (dy > 72 && sheetPanel.scrollTop <= 0) closeDialog('detailSheet');
    });
  }

  // Mobile touch horizontal swipe gestures (right: watch/undo, left: remove + undo)
  let swipeState = null;
  itemsList.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    if (e.target.closest('button, a, input, select')) return;
    const card = e.target.closest('.card[data-item-id]');
    if (!card) return;
    swipeState = {
      card,
      id: card.dataset.itemId,
      startX: e.clientX,
      startY: e.clientY,
      dx: 0,
      active: false
    };
  });
  itemsList.addEventListener('pointermove', (e) => {
    if (!swipeState || e.pointerType !== 'touch') return;
    const dx = e.clientX - swipeState.startX;
    const dy = e.clientY - swipeState.startY;
    if (!swipeState.active) {
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        swipeState.active = true;
      } else if (Math.abs(dy) > 12) {
        swipeState = null;
        return;
      }
    }
    if (!swipeState.active) return;
    const clamped = Math.max(-96, Math.min(96, dx));
    swipeState.dx = clamped;
    swipeState.card.style.setProperty('--swipe-x', `${Math.round(clamped)}px`);
    swipeState.card.classList.toggle('is-swiping-watch', clamped > 24);
    swipeState.card.classList.toggle('is-swiping-delete', clamped < -24);
  });
  const endSwipe = () => {
    if (!swipeState) return;
    const { card, id, dx, active } = swipeState;
    swipeState = null;
    card.style.removeProperty('--swipe-x');
    card.classList.remove('is-swiping-watch', 'is-swiping-delete');
    if (!active) return;
    if (dx >= 68) toggleWatched(id);
    else if (dx <= -68) deleteItem(id);
  };
  itemsList.addEventListener('pointerup', endSwipe);
  itemsList.addEventListener('pointercancel', endSwipe);

  window.addEventListener('online', () => {
    if (runtime.currentUser) {
      flushPendingItems();
      if (cloudSync.pendingIds.size === 0 && !cloudSync.pendingRoot) {
        cloudSync.status = 'synced';
        updateAuthUI();
      }
    }
  });

  window.addEventListener('offline', () => {
    if (runtime.currentUser) {
      cloudSync.status = 'offline';
      updateAuthUI();
    }
  });

  window.addEventListener(
    'scroll',
    () => {
      if (Date.now() - cardMenuOpenedAt > 200) closeCardMenu(false);
    },
    { passive: true }
  );
  document.addEventListener('visibilitychange', () => {
    if (
      runtime.currentUser &&
      document.visibilityState === 'hidden' &&
      (cloudSync.saveTimer || cloudSync.pendingIds.size > 0)
    ) {
      flushPendingItems();
    }
  });
}

async function boot() {
  purgeLegacyGitHubSync();
  setMetaSyncHook(syncItemMetaOnly);
  initTheme();
  runtime.seedData = await loadSeedData();
  load();
  document.getElementById('sortSelect').value = state.sort || 'o';
  syncAddControlsToViewAndTab();
  updateAppBranding();
  render();
  bindEvents();
  try {
    const deepId = new URL(window.location.href).searchParams.get('item');
    if (deepId) openDetailSheet(deepId);
  } catch {}
  window.requestAnimationFrame(() => setTimeout(() => initFirebase(), 450));

  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

boot();
