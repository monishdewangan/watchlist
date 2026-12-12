// ============================================================================
// Your Watching Insights (Pure Inline SVG + Accessible Text Alternatives)
// ============================================================================

import { CATEGORIES, parseItemNote } from './data.js';
import { state } from './state.js';
import { el, openDialog } from './ui.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function renderMonthlyChart(watched) {
  const section = el('section', 'insights-section');
  section.appendChild(el('h4', 'insights-heading', 'Watched by month'));

  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    months.push({ key, label, count: 0 });
  }

  watched.forEach((it) => {
    if (!it.watchedAt) return;
    const prefix = it.watchedAt.slice(0, 7);
    const slot = months.find((m) => m.key === prefix);
    if (slot) slot.count++;
  });

  const maxCount = Math.max(1, ...months.map((m) => m.count));
  const totalLogged = months.reduce((a, b) => a + b.count, 0);

  if (totalLogged === 0) {
    section.appendChild(
      el(
        'p',
        'dialog-desc compact',
        'No watched dates recorded in the past 6 months yet. Dates are captured automatically when you mark titles watched.'
      )
    );
    return section;
  }

  const svg = svgEl('svg', {
    class: 'insights-svg',
    viewBox: '0 0 360 120',
    role: 'img',
    'aria-label': `Watched per month: ${months.map((m) => `${m.label} ${m.count}`).join(', ')}`
  });

  months.forEach((m, idx) => {
    const x = 14 + idx * 56;
    const barMaxH = 74;
    const barH = Math.max(4, Math.round((m.count / maxCount) * barMaxH));
    const y = 84 - barH;
    svg.appendChild(
      svgEl('rect', {
        x,
        y,
        width: 36,
        height: barH,
        rx: 5,
        class: m.count > 0 ? 'insight-bar-fill' : 'insight-bar-empty'
      })
    );
    const valTxt = svgEl('text', { x: x + 18, y: y - 5, 'text-anchor': 'middle', class: 'insight-val' });
    valTxt.textContent = String(m.count);
    const lblTxt = svgEl('text', { x: x + 18, y: 106, 'text-anchor': 'middle', class: 'insight-lbl' });
    lblTxt.textContent = m.label;
    svg.append(valTxt, lblTxt);
  });

  const listAlt = el('ul', 'insights-alt-list');
  months.forEach((m) => listAlt.appendChild(el('li', '', `${m.label}: ${m.count} watched`)));
  section.append(svg, listAlt);
  return section;
}

function renderCategoryRatings(watched) {
  const section = el('section', 'insights-section');
  section.appendChild(el('h4', 'insights-heading', 'Average rating by category'));

  const rows = CATEGORIES.map((cat) => {
    const rated = watched.filter((i) => i.c === cat.id && i.r > 0);
    const avg = rated.length ? rated.reduce((a, b) => a + b.r, 0) / rated.length : 0;
    return { name: cat.name, count: rated.length, avg };
  });

  if (rows.every((r) => r.count === 0)) {
    section.appendChild(
      el('p', 'dialog-desc compact', 'Rate watched titles (1–5 stars) to compare category averages here.')
    );
    return section;
  }

  const svg = svgEl('svg', {
    class: 'insights-svg',
    viewBox: '0 0 360 150',
    role: 'img',
    'aria-label': rows
      .filter((r) => r.count > 0)
      .map((r) => `${r.name}: ${r.avg.toFixed(1)} out of 5`)
      .join(', ')
  });

  rows.forEach((r, idx) => {
    const y = 10 + idx * 23;
    const nameTxt = svgEl('text', { x: 0, y: y + 12, class: 'insight-cat-lbl' });
    nameTxt.textContent = r.name;
    svg.appendChild(nameTxt);

    svg.appendChild(
      svgEl('rect', { x: 112, y: y + 2, width: 184, height: 12, rx: 6, class: 'insight-bar-track' })
    );
    const w = Math.round((r.avg / 5) * 184);
    if (w > 0) {
      svg.appendChild(
        svgEl('rect', { x: 112, y: y + 2, width: w, height: 12, rx: 6, class: 'insight-bar-fill' })
      );
    }
    const scoreTxt = svgEl('text', { x: 356, y: y + 12, 'text-anchor': 'end', class: 'insight-val' });
    scoreTxt.textContent = r.count ? `${r.avg.toFixed(1)} (${r.count})` : '—';
    svg.appendChild(scoreTxt);
  });

  section.appendChild(svg);
  return section;
}

function renderTopGenres(activeItems) {
  const counts = new Map();
  activeItems.forEach((it) => {
    if (it.meta && Array.isArray(it.meta.genres)) {
      it.meta.genres.forEach((g) => counts.set(g, (counts.get(g) || 0) + 1));
    }
  });
  if (!counts.size) return null;

  const top = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const section = el('section', 'insights-section');
  section.appendChild(el('h4', 'insights-heading', 'Top genres in enriched titles'));
  const pills = el('div', 'sheet-genres');
  top.forEach(([g, c]) => pills.appendChild(el('span', 'meta-chip', `${g} · ${c}`)));
  section.appendChild(pills);
  return section;
}

function renderPlatformBreakdown(activeItems) {
  const toWatch = activeItems.filter((i) => !i.d);
  const counts = new Map();
  toWatch.forEach((it) => {
    const parsed = parseItemNote(it.note);
    parsed.platforms.forEach((p) => {
      const clean = p.replace(/\s*\(add-on\)/i, '').trim();
      counts.set(clean, (counts.get(clean) || 0) + 1);
    });
  });
  if (!counts.size) return null;

  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  const section = el('section', 'insights-section');
  section.appendChild(el('h4', 'insights-heading', 'To Watch by streaming platform'));
  const pills = el('div', 'sheet-genres');
  sorted.forEach(([plat, c]) => pills.appendChild(el('span', 'meta-chip', `${plat} · ${c}`)));
  section.appendChild(pills);
  return section;
}

export function openInsightsDialog() {
  const container = document.getElementById('insightsBody');
  if (!container) return;
  container.textContent = '';

  const active = state.items.filter((i) => !i.deleted);
  const watched = active.filter((i) => i.d);
  const rated = watched.filter((i) => i.r > 0);
  const avgAll = rated.length ? (rated.reduce((a, b) => a + b.r, 0) / rated.length).toFixed(1) : '—';

  const summary = el(
    'p',
    'dialog-desc',
    `${watched.length} watched of ${active.length} titles · ${rated.length} rated · Overall average: ${avgAll === '—' ? '—' : `${avgAll} / 5`}.`
  );
  container.appendChild(summary);
  container.appendChild(renderMonthlyChart(watched));
  container.appendChild(renderCategoryRatings(watched));
  const genresSec = renderTopGenres(active);
  if (genresSec) container.appendChild(genresSec);
  const platSec = renderPlatformBreakdown(active);
  if (platSec) container.appendChild(platSec);

  openDialog('insightsDialog');
}
