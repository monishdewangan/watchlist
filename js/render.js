// ============================================================================
// Watchlist Rendering with Keyed Card Reconciliation & Incremental Pagination
// ============================================================================

import { CATEGORIES, PAGE_SIZE, getCategoryName, filterAndSortItems, parseItemNote } from './data.js';
import { state, cloudSync, runtime } from './state.js';
import { el, svgIcon } from './ui.js';
import { save } from './storage.js';
import { scheduleMetadataEnrichment } from './metadata.js';

const cardCache = new Map();

export function renderStats(activeItems, watched) {
  const rated = watched.filter((i) => i.r > 0);
  const avg = rated.length ? (rated.reduce((a, b) => a + b.r, 0) / rated.length).toFixed(1) : '—';
  const pct = activeItems.length ? Math.round((watched.length / activeItems.length) * 100) : 0;

  const strip = document.getElementById('statsGrid');
  if (strip) {
    strip.textContent = '';
    const summary = el('p', 'progress-strip-text');
    summary.id = 'progressText';

    const countStrong = el('strong', 'progress-strong', `${watched.length} / ${activeItems.length}`);
    const pctSpan = el('span', 'progress-metric', `${pct}%`);
    summary.append(
      countStrong,
      document.createTextNode(' watched · '),
      pctSpan,
      document.createTextNode(' complete')
    );
    // Only show an average once something has actually been rated
    if (avg !== '—') {
      summary.append(document.createTextNode(' · Avg '), el('span', 'progress-metric', `${avg} / 5`));
    }

    const track = el('div', 'progress-strip-track');
    track.setAttribute('aria-hidden', 'true');
    const fill = el('div', 'progress-strip-fill');
    fill.style.width = `${pct}%`;
    track.appendChild(fill);

    strip.append(summary, track);
  }
}

function createCategoryButton(id, label, countText, pct, isAll = false) {
  const isActive = state.tab === id;
  const btn = el('button', `cat-btn${isAll ? ' cat-btn-all' : ''}${isActive ? ' active' : ''}`);
  btn.type = 'button';
  btn.dataset.action = 'set-tab';
  btn.dataset.tab = id;
  btn.dataset.cat = id;
  btn.setAttribute('aria-pressed', String(isActive));

  const topRow = el('div', 'cat-top');
  const nameWrap = el('span', 'cat-name-wrap');
  const swatch = el('span', 'cat-swatch');
  swatch.setAttribute('aria-hidden', 'true');
  nameWrap.append(swatch, el('span', 'cat-name', label));
  topRow.append(nameWrap, el('span', 'cat-count', countText));

  const bar = el('div', 'cat-bar');
  bar.setAttribute('aria-hidden', 'true');
  const fill = el('div', 'cat-bar-fill');
  fill.style.width = `${pct}%`;
  bar.appendChild(fill);

  btn.append(topRow, bar);
  return btn;
}

export function renderCategories(activeItems, watched) {
  const bar = document.getElementById('categoriesBar');
  bar.textContent = '';

  const allPct = activeItems.length ? (watched.length / activeItems.length) * 100 : 0;
  bar.appendChild(
    createCategoryButton('all', 'All', `${watched.length}/${activeItems.length}`, allPct, true)
  );

  CATEGORIES.forEach((cat) => {
    const catItems = activeItems.filter((i) => i.c === cat.id);
    const catWatched = catItems.filter((i) => i.d).length;
    const catPct = catItems.length ? (catWatched / catItems.length) * 100 : 0;
    bar.appendChild(
      createCategoryButton(cat.id, cat.name, `${catWatched}/${catItems.length}`, catPct, false)
    );
  });
}

export function updateStarsRowVisuals(starsRow, currentRating, activeRating = currentRating) {
  const stars = starsRow.querySelectorAll('.star');
  stars.forEach((starEl, idx) => {
    const score = idx + 1;
    starEl.classList.toggle('active', score <= activeRating);
    starEl.setAttribute('aria-checked', String(score === currentRating));
    const focusTarget = currentRating > 0 ? currentRating : 1;
    starEl.tabIndex = score === focusTarget ? 0 : -1;
  });
}

export function hoverStars(starsRow, score) {
  const stars = starsRow.querySelectorAll('.star');
  stars.forEach((starEl, idx) => {
    starEl.classList.toggle('active', idx + 1 <= score);
  });
}

export function resetStars(starsRow, currentRating) {
  const stars = starsRow.querySelectorAll('.star');
  stars.forEach((starEl, idx) => {
    starEl.classList.toggle('active', idx + 1 <= currentRating);
  });
}

export function titleInitial(title) {
  // Array.from keeps emoji / astral-plane characters whole (charAt(0) would split the surrogate pair)
  const first = Array.from(String(title).replace(/^(the|a|an)\s+/i, ''))[0];
  return first ? first.toUpperCase() : '?';
}

function buildTypographicTile(item) {
  const tile = el('div', 'poster-tile');
  tile.setAttribute('aria-hidden', 'true');
  const initial = titleInitial(item.t);
  if (state.viewMode === 'posters') {
    // Poster grid: a designed 2:3 "one-sheet" with a watermark initial (drawn in CSS from data-initial).
    // The title is not repeated here because it already sits directly under the tile.
    tile.dataset.initial = initial;
  } else {
    tile.appendChild(el('span', 'poster-tile-mini', initial));
  }
  return tile;
}

export function renderCard(item, index = 0) {
  const catName = getCategoryName(item.c);
  const card = el('article', `card${runtime.highlightItemId === item.id ? ' is-highlight' : ''}`);
  card.dataset.itemId = item.id;
  card.dataset.cat = item.c;

  const showRank = state.tab !== 'all' && state.sort === 'o' && item.k > 0 && item.k <= 10;

  const posterWrap = el('div', 'card-poster-wrap');
  const metaObj = item.meta && !item.meta.failed ? item.meta : null;
  if (metaObj && metaObj.poster) {
    posterWrap.classList.add('has-poster');
    const img = document.createElement('img');
    img.className = 'card-poster-img';
    img.width = 342;
    img.height = 513;
    img.loading = index < 6 ? 'eager' : 'lazy';
    if (index < 6) img.setAttribute('fetchpriority', 'high');
    img.decoding = 'async';
    img.alt = '';
    const tmdbMatch = metaObj.poster.match(/^(https:\/\/image\.tmdb\.org\/t\/p\/)(?:w\d+|original)(\/.*)$/);
    if (tmdbMatch) {
      img.srcset = `${tmdbMatch[1]}w185${tmdbMatch[2]} 185w, ${tmdbMatch[1]}w342${tmdbMatch[2]} 342w, ${tmdbMatch[1]}w500${tmdbMatch[2]} 500w`;
      img.sizes = '(max-width: 639px) 46vw, (max-width: 1199px) 24vw, 210px';
    }
    img.src = metaObj.poster;
    if (img.complete && img.naturalWidth > 0) {
      img.classList.add('is-loaded');
    } else {
      img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
    }
    img.addEventListener(
      'error',
      () => {
        img.remove();
        posterWrap.classList.remove('has-poster');
        posterWrap.appendChild(buildTypographicTile(item));
      },
      { once: true }
    );
    posterWrap.appendChild(img);
  } else {
    posterWrap.appendChild(buildTypographicTile(item));
  }

  if (showRank && state.viewMode === 'posters') {
    const rank = el('span', 'priority-badge', `#${item.k}`);
    rank.setAttribute('aria-label', `Curated pick #${item.k}`);
    posterWrap.appendChild(rank);
  }

  const body = el('div', 'card-body');
  const titleRow = el('div', 'card-title-row');
  titleRow.appendChild(el('h2', 'card-title', item.t));
  if (showRank && state.viewMode !== 'posters') {
    const rank = el('span', 'priority-badge', `#${item.k}`);
    rank.setAttribute('aria-label', `Curated pick #${item.k}`);
    titleRow.appendChild(rank);
  }

  // Quiet single-line metadata with at most ONE category cue
  const metaLine = el('div', 'card-meta-line');
  if (state.tab === 'all') {
    const catCue = el('span', 'meta-cat-cue');
    const dot = el('span', 'cat-dot');
    dot.setAttribute('aria-hidden', 'true');
    catCue.append(dot, document.createTextNode(catName));
    metaLine.appendChild(catCue);
  }
  const quietParts = [];
  if (item.y) quietParts.push(item.y);
  if (metaObj && metaObj.runtime && state.viewMode !== 'compact') quietParts.push(metaObj.runtime);
  if (metaObj && metaObj.score > 0) quietParts.push(`★ ${metaObj.score}`);
  if (quietParts.length) {
    if (state.tab === 'all') {
      metaLine.appendChild(el('span', 'meta-sep', '·'));
    }
    metaLine.appendChild(el('span', 'meta-quiet-text', quietParts.join(' · ')));
  }
  const parsedNote = parseItemNote(item.note);
  if (parsedNote.platforms.length) {
    if (metaLine.childNodes.length) metaLine.appendChild(el('span', 'meta-sep', '·'));
    const maxPlats = state.viewMode === 'list' ? 2 : 1;
    const platWrap = el('span', 'meta-platforms');
    const shown = parsedNote.platforms.slice(0, maxPlats);
    const labelText =
      shown.join(', ') +
      (parsedNote.platforms.length > maxPlats ? ` +${parsedNote.platforms.length - maxPlats}` : '') +
      (parsedNote.unconfirmed ? ' †' : '');
    const chip = el('span', 'meta-platform', labelText);
    if (parsedNote.unconfirmed) {
      chip.title = `${parsedNote.platforms.join(', ')} — verify current availability in app`;
    } else if (parsedNote.platforms.length > maxPlats) {
      chip.title = parsedNote.platforms.join(', ');
    }
    platWrap.appendChild(chip);
    metaLine.appendChild(platWrap);
  }
  if (parsedNote.detail) {
    if (metaLine.childNodes.length) metaLine.appendChild(el('span', 'meta-sep', '·'));
    if (parsedNote.isCustomOnly) {
      const noteFlag = el('span', 'meta-note-flag', 'Note');
      noteFlag.title = parsedNote.detail;
      metaLine.appendChild(noteFlag);
    } else {
      const noteAlert = el('span', 'meta-note-alert', state.viewMode === 'list' ? parsedNote.detail : 'Note');
      noteAlert.title = parsedNote.detail;
      metaLine.appendChild(noteAlert);
    }
  }

  body.append(titleRow);
  if (metaLine.childNodes.length) body.appendChild(metaLine);
  if (metaObj && metaObj.overview && state.viewMode === 'list') {
    body.appendChild(el('p', 'card-overview', metaObj.overview));
  }

  const actions = el('div', 'card-actions');
  if (item.d) {
    const stars = el('div', 'stars');
    stars.setAttribute('role', 'radiogroup');
    stars.setAttribute('aria-label', `Rate ${item.t}`);
    stars.dataset.rating = String(item.r);
    stars.dataset.id = item.id;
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
    actions.appendChild(stars);
  }

  const btns = el('div', 'card-btns');
  const watchBtn = el('button', 'card-btn card-btn-primary');
  watchBtn.type = 'button';
  watchBtn.dataset.action = 'toggle-watched';
  watchBtn.dataset.id = item.id;
  if (item.d) {
    watchBtn.setAttribute('aria-label', `Move ${item.t} back to To Watch`);
    watchBtn.title = 'Move back to To Watch';
    watchBtn.append(svgIcon('ic-undo'), el('span', 'card-btn-label', 'To Watch'));
  } else {
    watchBtn.setAttribute('aria-label', `Mark ${item.t} as watched`);
    watchBtn.append(svgIcon('ic-check'), el('span', 'card-btn-label', 'Watched'));
  }

  const moreBtn = el('button', 'card-btn card-btn-icon card-more-btn');
  moreBtn.type = 'button';
  moreBtn.dataset.action = 'toggle-card-menu';
  moreBtn.dataset.id = item.id;
  moreBtn.setAttribute('aria-haspopup', 'menu');
  moreBtn.setAttribute('aria-expanded', 'false');
  moreBtn.setAttribute('aria-controls', 'cardMenu');
  moreBtn.setAttribute('aria-label', `More actions for ${item.t}`);
  moreBtn.title = 'More actions';
  moreBtn.appendChild(svgIcon('ic-more'));

  btns.append(watchBtn, moreBtn);
  actions.appendChild(btns);
  body.appendChild(actions);

  card.append(posterWrap, body);
  return card;
}

function cardSignature(item) {
  const m = item.meta
    ? `${item.meta.poster || ''}|${item.meta.score || 0}|${item.meta.runtime || ''}|${item.meta.overview || ''}|${item.meta.failed ? 1 : 0}`
    : '';
  const rankKey = state.tab !== 'all' && state.sort === 'o' && item.k > 0 && item.k <= 10 ? item.k : 0;
  return `${item.c}|${item.t}|${item.y}|${item.d}|${item.r}|${item.note || ''}|${item.watchedAt || ''}|${rankKey}|${state.viewMode}|${state.tab === 'all'}|${runtime.highlightItemId === item.id}|${m}`;
}

function buildEmptyState(q, activeItems, platformFilter = '') {
  const empty = el('div', 'empty');
  empty.appendChild(svgIcon(q || platformFilter ? 'ic-search' : 'ic-film', 'icon empty-icon'));

  if (q || platformFilter) {
    empty.appendChild(el('h2', '', 'No matching titles here'));
    const scopeLabel = `${getCategoryName(state.tab)} (${state.view ? 'Already Watched' : 'To Watch'})`;
    const filterDesc = platformFilter
      ? q
        ? `Nothing on ${platformFilter} in ${scopeLabel} matched “${q}”.`
        : `No titles on ${platformFilter} in ${scopeLabel}.`
      : `Nothing in ${scopeLabel} matched “${q}”.`;
    empty.appendChild(el('p', '', filterDesc));
    const altMatches =
      q && !platformFilter
        ? activeItems.filter(
            (i) =>
              i.t.toLowerCase().includes(q) ||
              (i.y && i.y.toLowerCase().includes(q)) ||
              (i.note && i.note.toLowerCase().includes(q))
          )
        : [];
    if (altMatches.length > 0) {
      const firstMatch = altMatches[0];
      const targetTab = altMatches.some((m) => m.c !== state.tab) ? 'all' : state.tab;
      const targetView = firstMatch.d;
      const hintBox = el('div', 'empty-hint-box');
      const msg = document.createElement('span');
      msg.appendChild(document.createTextNode(`Found ${altMatches.length} match in `));
      msg.appendChild(
        el(
          'strong',
          '',
          `${targetTab === 'all' ? 'All Categories · ' : ''}${targetView ? 'Already Watched' : 'To Watch'}`
        )
      );
      const jumpBtn = el('button', 'btn btn-primary', 'Show match');
      jumpBtn.type = 'button';
      jumpBtn.dataset.action = 'jump-match';
      jumpBtn.dataset.tab = targetTab;
      jumpBtn.dataset.view = String(targetView);
      hintBox.append(msg, jumpBtn);
      empty.appendChild(hintBox);
    } else {
      const clearBtn = el(
        'button',
        'btn btn-primary',
        platformFilter && !q ? 'Clear platform filter' : 'Clear search'
      );
      clearBtn.type = 'button';
      clearBtn.dataset.action = 'clear-search';
      empty.appendChild(clearBtn);
    }
    return empty;
  }

  if (activeItems.length === 0) {
    if (runtime.currentUser && cloudSync.status === 'error') {
      empty.appendChild(el('h2', '', 'Cloud sync is paused'));
      empty.appendChild(
        el('p', '', 'We couldn’t load your synced watchlist right now. Retry syncing or add titles locally.')
      );
      const retryBtn = el('button', 'btn btn-primary', 'Retry sync');
      retryBtn.type = 'button';
      retryBtn.dataset.action = 'retry-sync';
      empty.appendChild(retryBtn);
      return empty;
    }
    if (navigator.onLine === false) {
      empty.appendChild(el('h2', '', 'You’re offline'));
      empty.appendChild(
        el('p', '', 'You can still add titles or import a backup JSON file locally in this browser.')
      );
      const addOfflineBtn = el('button', 'btn btn-primary', 'Quick Add title');
      addOfflineBtn.type = 'button';
      addOfflineBtn.dataset.action = 'open-quick-add';
      empty.appendChild(addOfflineBtn);
      return empty;
    }

    empty.appendChild(el('h2', '', 'Your watchlist is empty'));
    empty.appendChild(
      el('p', '', 'Add your first film, anime, or series via Quick Add, or load the curated starter list.')
    );
    const actionsRow = el('div', 'empty-actions');
    const quickBtn = el('button', 'btn btn-primary', 'Quick Add title');
    quickBtn.type = 'button';
    quickBtn.dataset.action = 'open-quick-add';
    const starterBtn = el('button', 'btn', 'Load curated list');
    starterBtn.type = 'button';
    starterBtn.dataset.action = 'reset-defaults';
    actionsRow.append(quickBtn, starterBtn);
    empty.appendChild(actionsRow);
    return empty;
  }

  if (state.view === 1) {
    empty.appendChild(el('h2', '', 'Nothing watched yet'));
    empty.appendChild(
      el('p', '', 'Mark titles as watched from your To Watch queue to record dates, notes, and ratings.')
    );
    const toWatchBtn = el('button', 'btn btn-primary', 'Browse To Watch');
    toWatchBtn.type = 'button';
    toWatchBtn.dataset.action = 'set-view';
    toWatchBtn.dataset.view = '0';
    empty.appendChild(toWatchBtn);
    return empty;
  }

  empty.appendChild(el('h2', '', `No titles in ${getCategoryName(state.tab)}`));
  empty.appendChild(
    el('p', '', 'Look up a title with posters and metadata attached, or browse another category.')
  );
  const addFocusBtn = el('button', 'btn btn-primary', 'Quick Add title');
  addFocusBtn.type = 'button';
  addFocusBtn.dataset.action = 'open-quick-add';
  empty.appendChild(addFocusBtn);
  return empty;
}

export function render() {
  const activeItems = state.items.filter((i) => !i.deleted);
  const watched = activeItems.filter((i) => i.d);

  renderStats(activeItems, watched);
  renderCategories(activeItems, watched);

  const viewToWatchBtn = document.getElementById('viewToWatch');
  const viewWatchedBtn = document.getElementById('viewWatched');
  const mobToWatchBtn = document.getElementById('mobileNavToWatch');
  const mobWatchedBtn = document.getElementById('mobileNavWatched');
  const isWatchedView = state.view === 1;
  if (viewToWatchBtn && viewWatchedBtn) {
    viewToWatchBtn.className = !isWatchedView ? 'active' : '';
    viewWatchedBtn.className = isWatchedView ? 'active' : '';
    viewToWatchBtn.setAttribute('aria-selected', String(!isWatchedView));
    viewWatchedBtn.setAttribute('aria-selected', String(isWatchedView));
    viewToWatchBtn.tabIndex = !isWatchedView ? 0 : -1;
    viewWatchedBtn.tabIndex = isWatchedView ? 0 : -1;
  }
  if (mobToWatchBtn && mobWatchedBtn) {
    mobToWatchBtn.classList.toggle('active', !isWatchedView);
    mobWatchedBtn.classList.toggle('active', isWatchedView);
    mobToWatchBtn.setAttribute('aria-pressed', String(!isWatchedView));
    mobWatchedBtn.setAttribute('aria-pressed', String(isWatchedView));
  }

  const postersBtn = document.getElementById('viewModePosters');
  const listBtn = document.getElementById('viewModeList');
  const compactBtn = document.getElementById('viewModeCompact');
  if (postersBtn && listBtn && compactBtn) {
    [
      [postersBtn, 'posters'],
      [listBtn, 'list'],
      [compactBtn, 'compact']
    ].forEach(([btn, modeName]) => {
      const on = state.viewMode === modeName;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
  }

  const currentCatName = state.tab === 'all' ? 'Watchlist' : getCategoryName(state.tab);
  document.getElementById('addInput').placeholder =
    `Add to ${state.view ? 'Already Watched' : 'To Watch'} (${currentCatName})…`;

  const searchInput = document.getElementById('searchInput');
  const q = (searchInput.value || '').trim().toLowerCase();
  document.getElementById('clearSearchBtn').hidden = !q;

  const sortSelect = document.getElementById('sortSelect');
  const ratingOpt = sortSelect.querySelector('option[value="r-desc"]');
  if (ratingOpt) {
    ratingOpt.hidden = state.view === 0;
    ratingOpt.disabled = state.view === 0;
  }
  if (state.view === 0 && sortSelect.value === 'r-desc') {
    sortSelect.value = 'o';
  }
  const sortVal = sortSelect.value;
  if (sortVal !== state.sort) {
    state.sort = sortVal;
    save(false);
  }

  const platformSelect = document.getElementById('platformFilter');
  const platformVal = platformSelect ? platformSelect.value : runtime.platformFilter || '';
  if (runtime.platformFilter !== platformVal) {
    runtime.platformFilter = platformVal;
  }

  const list = filterAndSortItems(activeItems, {
    tab: state.tab,
    view: state.view,
    query: q,
    sort: sortVal,
    platform: platformVal
  });

  const listEl = document.getElementById('itemsList');
  const modeClass =
    state.viewMode === 'posters'
      ? 'view-posters'
      : state.viewMode === 'compact'
        ? 'view-compact'
        : 'view-list';
  listEl.className = `grid ${modeClass}`;

  if (!list.length) {
    cardCache.clear();
    listEl.textContent = '';
    listEl.appendChild(buildEmptyState(q, activeItems, platformVal));
    return;
  }

  const effectiveLimit = list.length > 120 ? runtime.visibleLimit : list.length;
  const pageSlice = list.slice(0, effectiveLimit);
  const nextKeys = new Set();
  const frag = document.createDocumentFragment();

  pageSlice.forEach((item, idx) => {
    nextKeys.add(item.id);
    const sig = cardSignature(item);
    const cached = cardCache.get(item.id);
    if (cached && cached.sig === sig) {
      frag.appendChild(cached.node);
    } else {
      const node = renderCard(item, idx);
      cardCache.set(item.id, { sig, node });
      frag.appendChild(node);
    }
  });

  for (const existingKey of Array.from(cardCache.keys())) {
    if (!nextKeys.has(existingKey)) cardCache.delete(existingKey);
  }

  if (list.length > effectiveLimit) {
    const wrap = el('div', 'load-more-wrap');
    const moreBtn = el('button', 'btn', `Show More (${list.length - effectiveLimit} remaining)`);
    moreBtn.type = 'button';
    moreBtn.dataset.action = 'load-more';
    wrap.appendChild(moreBtn);
    frag.appendChild(wrap);
  }

  listEl.textContent = '';
  listEl.appendChild(frag);
  scheduleMetadataEnrichment(pageSlice.slice(0, 24), render);
}

export { PAGE_SIZE };
