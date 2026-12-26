import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { URL } from 'node:url';

import {
  CATEGORIES,
  STREAMING_PLATFORMS,
  parseRawTitleYear,
  parseItemNote,
  validateAndSanitizeItem,
  validateAndSanitizePayload,
  mergeItem,
  compareByYear,
  sortByCuratedOrder,
  filterAndSortItems,
  formatPossessiveName,
  mapFirebaseError,
  UUID_RE
} from '../../js/data.js';
import { formatReadableListText, formatCsvContent, computeImportPreview } from '../../js/export.js';

test('parseRawTitleYear extracts title and year ranges cleanly', () => {
  assert.deepEqual(parseRawTitleYear('Parasite (2019)'), { title: 'Parasite', year: '2019' });
  assert.deepEqual(parseRawTitleYear('Shogun (2024-)'), { title: 'Shogun', year: '2024-' });
  assert.deepEqual(parseRawTitleYear('Spider-Man (2018-2023)'), { title: 'Spider-Man', year: '2018-2023' });
  assert.deepEqual(parseRawTitleYear('Title Without Year'), { title: 'Title Without Year', year: '' });
  assert.deepEqual(parseRawTitleYear('Movie (Director Cut)'), { title: 'Movie (Director Cut)', year: '' });
});

test('validateAndSanitizeItem repairs legacy ids and rejects malformed items', () => {
  const seen = new Set();
  const badCat = validateAndSanitizeItem({ id: '1', c: 'unknown', t: 'Test' }, seen, 1);
  assert.equal(badCat.item, null);

  const repaired = validateAndSanitizeItem(
    { id: 'i0', c: 'movies', t: 'Gladiator', y: '2000', d: 0, r: 5, k: 7 },
    seen,
    1
  );
  assert.ok(UUID_RE.test(repaired.item.id));
  assert.equal(repaired.repaired, true);
  assert.equal(repaired.item.r, 0, 'Unwatched items clamp rating to 0');
});

test('validateAndSanitizePayload enforces unique UUIDs and reports skipped entries', () => {
  const sameId = '11111111-1111-4111-8111-111111111111';
  const res = validateAndSanitizePayload({
    items: [
      { id: sameId, c: 'anime', t: 'Frieren', y: '2023', d: 1, r: 5 },
      { id: sameId, c: 'anime', t: 'Monster', y: '2004', d: 0, r: 0 },
      { id: 'bad', c: 'badcat', t: 'Broken' }
    ]
  });
  assert.equal(res.valid, true);
  assert.equal(res.items.length, 2);
  assert.equal(res.skippedCount, 1);
  assert.notEqual(res.items[0].id, res.items[1].id);
});

test('mergeItem respects monotonic updatedAt and soft-delete tombstones', () => {
  const older = { id: 'a', t: 'Test', c: 'movies', u: 100, d: 0, deleted: false };
  const newerDelete = { id: 'a', t: 'Test', c: 'movies', u: 200, d: 0, deleted: true };
  assert.equal(mergeItem(older, newerDelete).deleted, true);
  assert.equal(mergeItem(newerDelete, older).deleted, true);
});

test('mergeItem keeps user rating edits intact when background metadata is merged', () => {
  const withUserRating = {
    id: 'm1',
    c: 'anime',
    t: 'Frieren',
    y: '2023',
    d: 1,
    r: 5,
    u: 250,
    deleted: false
  };
  const withStaleStateNewMeta = {
    id: 'm1',
    c: 'anime',
    t: 'Frieren',
    y: '2023',
    d: 0,
    r: 0,
    u: 100,
    deleted: false,
    meta: { source: 'jikan', sourceId: '52991', poster: 'https://cdn.myanimelist.net/a.jpg', fetchedAt: 999 }
  };
  const merged = mergeItem(withStaleStateNewMeta, withUserRating);
  assert.equal(merged.d, 1);
  assert.equal(merged.r, 5);
  assert.equal(merged.meta.poster, 'https://cdn.myanimelist.net/a.jpg');
});

test('compareByYear sorts missing years strictly last in both directions', () => {
  const a = { id: '1', t: 'Old', y: '1999', o: 1, k: 0 };
  const b = { id: '2', t: 'New', y: '2024', o: 2, k: 0 };
  const blank = { id: '3', t: 'Blank', y: '', o: 3, k: 0 };

  const desc = [blank, a, b].sort((x, y) => compareByYear(x, y, true));
  assert.deepEqual(
    desc.map((i) => i.t),
    ['New', 'Old', 'Blank']
  );

  const asc = [blank, b, a].sort((x, y) => compareByYear(x, y, false));
  assert.deepEqual(
    asc.map((i) => i.t),
    ['Old', 'New', 'Blank']
  );
});

test('filterAndSortItems supports query and category filtering', () => {
  const list = [
    { id: '1', c: 'movies', t: 'Inception', y: '2010', d: 1, r: 5, o: 1, k: 0, deleted: false },
    { id: '2', c: 'anime', t: 'Frieren', y: '2023', d: 0, r: 0, o: 2, k: 1, deleted: false },
    { id: '3', c: 'movies', t: 'Deleted Film', y: '2020', d: 0, r: 0, o: 3, k: 0, deleted: true }
  ];
  assert.equal(filterAndSortItems(list, { tab: 'all', view: 0, query: 'frier' }).length, 1);
  assert.equal(filterAndSortItems(list, { tab: 'all', view: 1, sort: 'r-desc' }).length, 1);
});

test('formatPossessiveName handles names ending in s', () => {
  assert.equal(formatPossessiveName('Monish'), 'Monish’s');
  assert.equal(formatPossessiveName('James'), 'James’');
  assert.equal(formatPossessiveName('Lucas'), 'Lucas’');
  assert.equal(formatPossessiveName('My'), 'My');
});

test('formatReadableListText, formatCsvContent, and computeImportPreview work cleanly', () => {
  const sample = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      c: 'movies',
      t: 'Parasite',
      y: '2019',
      d: 1,
      r: 5,
      o: 1,
      k: 0,
      deleted: false
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      c: 'movies',
      t: 'Arrival',
      y: '2016',
      d: 0,
      r: 0,
      o: 2,
      k: 3,
      deleted: false
    }
  ];
  const txt = formatReadableListText(sample, 'James', '2026-01-01');
  assert.match(txt, /JAMES’ WATCHLIST/);
  assert.match(txt, /Parasite \(2019\)/);

  const csv = formatCsvContent(sample);
  assert.match(csv, /"Movies","Already Watched","Parasite","2019","5","","",""/);

  const noteTest = validateAndSanitizeItem(
    {
      id: '44444444-4444-4444-8444-444444444444',
      c: 'movies',
      t: 'Drive My Car',
      y: '2021',
      d: 1,
      r: 5,
      note: 'Saw at midnight screening.',
      watchedAt: '2026-03-10'
    },
    new Set(),
    1
  );
  assert.equal(noteTest.item.note, 'Saw at midnight screening.');
  assert.equal(noteTest.item.watchedAt, '2026-03-10');

  const preview = computeImportPreview(sample, [
    sample[0],
    { id: '33333333-3333-4333-8333-333333333333', c: 'anime', t: 'Steins;Gate', y: '2011', d: 0, r: 0 }
  ]);
  assert.equal(preview.newCount, 1);
  assert.equal(preview.existingCount, 1);
});

test('mapFirebaseError translates known error codes to friendly text', () => {
  assert.match(mapFirebaseError({ code: 'auth/invalid-credential' }), /Incorrect email/);
  assert.match(mapFirebaseError({ code: 'auth/email-already-in-use' }), /already exists/);
  assert.equal(mapFirebaseError({ code: 'auth/popup-closed-by-user' }), '');
  assert.match(mapFirebaseError({ code: 'unknown/code' }), /Something went wrong/);
});

test('parseItemNote extracts streaming platforms, unconfirmed flags, and notes', () => {
  assert.deepEqual(parseItemNote('Watch on: Crunchyroll, Netflix'), {
    platforms: ['Crunchyroll', 'Netflix'],
    unconfirmed: false,
    detail: '',
    isCustomOnly: false
  });
  assert.deepEqual(parseItemNote('Watch on: Crunchyroll (confirm in app)'), {
    platforms: ['Crunchyroll'],
    unconfirmed: true,
    detail: '',
    isCustomOnly: false
  });
  assert.deepEqual(parseItemNote('Watch on: Prime Video · Leaving around 30 Dec'), {
    platforms: ['Prime Video'],
    unconfirmed: false,
    detail: 'Leaving around 30 Dec',
    isCustomOnly: false
  });
  assert.deepEqual(parseItemNote('Saw in IMAX'), {
    platforms: [],
    unconfirmed: false,
    detail: 'Saw in IMAX',
    isCustomOnly: true
  });
});

test('filterAndSortItems filters by streaming platform and searches notes', () => {
  const sample = [
    {
      id: '1',
      c: 'movies',
      t: 'The Truman Show',
      y: '1998',
      d: 0,
      r: 0,
      o: 1,
      k: 33,
      note: 'Watch on: Prime Video · Leaving around 30 Dec',
      deleted: false
    },
    {
      id: '2',
      c: 'movies',
      t: 'Zodiac',
      y: '2007',
      d: 0,
      r: 0,
      o: 2,
      k: 23,
      note: 'Watch on: Netflix',
      deleted: false
    }
  ];
  assert.equal(filterAndSortItems(sample, { view: 0, platform: 'Prime Video' }).length, 1);
  assert.equal(filterAndSortItems(sample, { view: 0, query: 'leaving' }).length, 1);
  assert.equal(filterAndSortItems(sample, { view: 0, query: 'netflix' })[0].t, 'Zodiac');
});

test('seed.json has 99 To Watch and 67 Watched (JioHotstar first)', () => {
  const seed = JSON.parse(fs.readFileSync(new URL('../../data/seed.json', import.meta.url), 'utf8'));
  const toWatchCount = CATEGORIES.reduce((sum, cat) => sum + (seed[cat.id] || []).length, 0);
  const watchedCount = CATEGORIES.reduce((sum, cat) => sum + ((seed.watched || {})[cat.id] || []).length, 0);
  assert.equal(toWatchCount, 99);
  assert.equal(watchedCount, 67);
  assert.equal(toWatchCount + watchedCount, 166);
  assert.equal(STREAMING_PLATFORMS[0], 'JioHotstar');
  assert.equal(seed.movies[0].line, "Schindler's List (1993)");
  assert.equal(seed.movies[24].line, '12 Angry Men (1957)');
  assert.equal(seed.mseries[3].line, 'Planet of the Apes Reboot Trilogy (2011-2017)');
  assert.equal(seed.animem[5], 'Tokyo Godfathers (2003)');
  assert.equal(seed.kdrama[4], 'Beyond Evil (2021)');
  assert.equal(seed.web[3].line, 'True Detective, Season 1 (2014)');
  assert.deepEqual(
    [
      { id: '1', t: 'Frieren', k: 1, o: 1, note: '' },
      { id: '2', t: "Schindler's List", k: 1, o: 20, note: 'Watch on: JioHotstar, Prime Video' }
    ]
      .sort(sortByCuratedOrder)
      .map((i) => i.t),
    ["Schindler's List", 'Frieren']
  );
});
