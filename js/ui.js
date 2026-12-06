// ============================================================================
// UI Primitives, Theme, Toast, Dialogs & Focus Management
// ============================================================================

import { THEME_KEY, MAX_TITLE_LENGTH, formatPossessiveName } from './data.js';
import { state, runtime, getOwnerDisplayName } from './state.js';

let toastTimer = null;

export function withViewTransition(fn) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (
    !prefersReduced &&
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function'
  ) {
    document.startViewTransition(() => {
      fn();
    });
  } else {
    fn();
  }
}

export function el(tag, className = '', text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null) node.textContent = text;
  return node;
}

export function svgIcon(symbolId, className = 'icon') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', `#${symbolId}`);
  svg.appendChild(use);
  return svg;
}

export function showToast(msg, onUndo = null, rateContext = null) {
  const toastEl = document.getElementById('toast');
  if (!toastEl) return;
  toastEl.textContent = '';
  toastEl.appendChild(el('span', 'toast-msg', msg));

  if (rateContext && typeof rateContext.onRate === 'function') {
    const rateWrap = el('div', 'toast-stars');
    rateWrap.setAttribute('role', 'group');
    rateWrap.setAttribute('aria-label', 'Quick rate title');
    for (let s = 1; s <= 5; s++) {
      const sb = el('button', 'toast-star-btn');
      sb.type = 'button';
      sb.setAttribute('aria-label', `Rate ${s} stars`);
      sb.appendChild(svgIcon('ic-star'));
      sb.addEventListener('click', () => {
        toastEl.classList.remove('show');
        rateContext.onRate(s);
      });
      rateWrap.appendChild(sb);
    }
    toastEl.appendChild(rateWrap);
  }

  if (typeof onUndo === 'function') {
    const btn = el('button', 'toast-undo', 'Undo');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      toastEl.classList.remove('show');
      onUndo();
    });
    toastEl.appendChild(btn);
  }

  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  const timeoutMs = rateContext ? 5400 : onUndo ? 4500 : 2600;
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), timeoutMs);
}

export function showError(elId, msg) {
  const node = document.getElementById(elId);
  if (!node || !msg) return;
  node.textContent = msg;
  node.hidden = false;
}

export function clearError(elId) {
  const node = document.getElementById(elId);
  if (node) {
    node.textContent = '';
    node.hidden = true;
  }
}

export function getFocusableIn(container) {
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]):not([hidden]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((elNode) => elNode.offsetParent !== null);
}

export function openDialog(id) {
  const dlg = document.getElementById(id);
  if (!dlg || !dlg.showModal || dlg.open) return;
  if (document.activeElement && document.activeElement instanceof HTMLElement) {
    runtime.lastDialogOpener = document.activeElement;
  }
  dlg.showModal();
  const focusables = getFocusableIn(dlg);
  if (focusables.length) focusables[0].focus();
}

export function closeDialog(id) {
  const dlg = document.getElementById(id);
  if (dlg && dlg.close && dlg.open) dlg.close();
}

export function updateAppBranding() {
  const name = getOwnerDisplayName();
  const possessive = formatPossessiveName(name);
  const heading = document.getElementById('appHeading');
  if (heading) {
    heading.textContent = '';
    heading.appendChild(document.createTextNode(`${possessive} `));
    heading.appendChild(el('span', '', 'Watchlist'));
  }
  document.title = `${possessive} Watchlist`;
}

export function initTheme() {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === 'dark' || t === 'light') {
      document.documentElement.setAttribute('data-theme', t);
    }
  } catch {}
  syncThemeMenuLabel();
}

export function syncThemeColorMeta() {
  const saved = document.documentElement.getAttribute('data-theme');
  const isDark =
    saved === 'dark' ||
    (saved !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const meta = document.getElementById('themeColorMeta');
  if (meta) meta.setAttribute('content', isDark ? '#0b0c10' : '#f8fafc');
}

export function syncThemeMenuLabel() {
  const label = document.getElementById('themeMenuLabel');
  if (label) {
    const saved = document.documentElement.getAttribute('data-theme');
    const cur =
      saved ||
      (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    label.textContent = cur === 'dark' ? 'Theme: Dark' : 'Theme: Light';
  }
  syncThemeColorMeta();
}

export function toggleTheme() {
  const cur =
    document.documentElement.getAttribute('data-theme') ||
    (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {}
  syncThemeMenuLabel();
}

export function applyThemeChoice(choice) {
  if (choice === 'light' || choice === 'dark') {
    document.documentElement.setAttribute('data-theme', choice);
    try {
      localStorage.setItem(THEME_KEY, choice);
    } catch {}
  } else {
    document.documentElement.removeAttribute('data-theme');
    try {
      localStorage.removeItem(THEME_KEY);
    } catch {}
  }
  syncThemeMenuLabel();
}

export function setHeaderMenuOpen(open) {
  const btn = document.getElementById('headerMenuBtn');
  const menu = document.getElementById('headerMenu');
  if (!btn || !menu) return;
  menu.hidden = !open;
  btn.setAttribute('aria-expanded', String(Boolean(open)));
}

export function syncAddControlsToViewAndTab() {
  const catSel = document.getElementById('addCategorySelect');
  const statusSel = document.getElementById('addStatusSelect');
  if (catSel) catSel.value = state.tab === 'all' ? '' : state.tab;
  if (statusSel) statusSel.value = state.view === 1 ? '1' : '0';
}

export function updateAddCharCount() {
  const input = document.getElementById('addInput');
  const countEl = document.getElementById('addCharCount');
  if (!input || !countEl) return;
  const len = input.value.length;
  countEl.hidden = len < 100;
  countEl.textContent = `${len}/${MAX_TITLE_LENGTH}`;
  countEl.classList.toggle('is-near-limit', len >= MAX_TITLE_LENGTH - 15);
}
