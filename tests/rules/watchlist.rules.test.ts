/* The watchlist page's own write against firestore.rules, on the emulator (`npm run test:rules`). */
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, setLogLevel, type Firestore } from 'firebase/firestore';
import films from '../../src/data/films2026.json';

const guest = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('../../src/services/firebase', () => ({ get db() { return guest.db; }, auth: {} }));

let env: RulesTestEnvironment;
let api: typeof import('../../src/services/watchlistSubmit');
const db = () => guest.db as Firestore;
const all = films.map((f) => f.id);
const picks = { name: 'Pat', email: '', seen: all, want: [] as string[] };

beforeAll(async () => {
  setLogLevel('silent');
  env = await initializeTestEnvironment({
    projectId: 'demo-seanscars',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
  guest.db = env.unauthenticatedContext().firestore();
  api = await import('../../src/services/watchlistSubmit');
});
afterAll(() => env?.cleanup());

describe('guests sending their 2026 watchlist', () => {
  it('saves every film, then updates the same record', async () => {
    const id = api.newPicksId();
    expect(await api.sendPicks(id, picks)).toBe(true);
    expect(await api.sendPicks(id, { ...picks, email: 'pat@example.com', seen: [], want: all })).toBe(true);
    expect((await getDoc(doc(db(), 'watchlists', id))).data()).toMatchObject({ name: 'Pat', email: 'pat@example.com', seen: [], want: all, seasonHint: '2027' });
    await assertFails(deleteDoc(doc(db(), 'watchlists', id)));
  });

  it('refuses anything else', async () => {
    const record = api.picksRecord(picks);
    const write = (over: object) => setDoc(doc(db(), 'watchlists', 'x'), { ...record, ...over });
    await assertSucceeds(write({}));
    for (const over of [{ name: '' }, { name: 'x'.repeat(41) }, { email: 5 }, { admin: true }, { updatedAt: new Date(0) },
      { seen: 'all' }, { seen: [{ a: 1 }] }, { seen: ['<b>hi</b>'] }, { want: Array(401).fill('a') }]) await assertFails(write(over));
  });
});
