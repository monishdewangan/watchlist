import test, { after, before, beforeEach } from 'node:test';
import fs from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';

let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'watchlist-rules-test',
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf8')
    }
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

after(async () => {
  await testEnv.cleanup();
});

test('unauthenticated users cannot read or write watchlists', async () => {
  const db = testEnv.unauthenticatedContext().firestore();
  await assertFails(db.doc('watchlists/alice').get());
  await assertFails(
    db.doc('watchlists/alice/items/item1').set({
      id: 'item1',
      c: 'movies',
      t: 'Parasite',
      d: 0,
      r: 0,
      u: 1
    })
  );
});

test('authenticated users can access only their own watchlist root and items', async () => {
  const alice = testEnv.authenticatedContext('alice').firestore();
  const bob = testEnv.authenticatedContext('bob').firestore();

  await assertSucceeds(
    alice.doc('watchlists/alice').set({
      ownerName: 'Alice',
      updatedAt: '2026-01-01T00:00:00Z',
      migratedV3: true,
      viewMode: 'compact'
    })
  );

  await assertSucceeds(
    alice.doc('watchlists/alice/items/id-1').set({
      id: 'id-1',
      c: 'movies',
      t: 'Arrival',
      y: '2016',
      d: 1,
      r: 5,
      o: 1,
      k: 1,
      u: 1000,
      note: 'Rewatch in IMAX when possible.',
      watchedAt: '2026-02-14',
      deleted: false
    })
  );

  await assertFails(bob.doc('watchlists/alice').get());
  await assertFails(bob.doc('watchlists/alice/items/id-1').get());
  await assertFails(bob.doc('watchlists/alice/items/id-1').delete());
});

test('rules validate schema fields and deny unknown collections', async () => {
  const alice = testEnv.authenticatedContext('alice').firestore();

  // Bad category rejected
  await assertFails(
    alice.doc('watchlists/alice/items/id-2').set({
      id: 'id-2',
      c: 'invalidcat',
      t: 'Bad',
      d: 0,
      r: 0,
      u: 1
    })
  );

  // Out of bounds rating rejected
  await assertFails(
    alice.doc('watchlists/alice/items/id-3').set({
      id: 'id-3',
      c: 'movies',
      t: 'Bad Rating',
      d: 1,
      r: 9,
      u: 1
    })
  );

  // Document ID mismatch rejected
  await assertFails(
    alice.doc('watchlists/alice/items/id-4').set({
      id: 'different-id',
      c: 'movies',
      t: 'Mismatch',
      d: 0,
      r: 0,
      u: 1
    })
  );

  // Oversized note rejected
  await assertFails(
    alice.doc('watchlists/alice/items/id-5').set({
      id: 'id-5',
      c: 'movies',
      t: 'Long Note',
      d: 1,
      r: 4,
      note: 'x'.repeat(501),
      u: 1
    })
  );

  // Unknown collection denied
  await assertFails(alice.doc('otherCollection/doc1').set({ ok: true }));
});
