import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('./firebase', () => ({ db: {} }));
import { fetchGuestPicks, loadGuestPickOrder } from './watchlistPopularity';
import { FILMS } from '../pages/oneNight/watchlist';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('guest popularity read', () => {
  it('requests just movie ids for this season, not names or email', async () => {
    const fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { document: { fields: { seen: { arrayValue: { values: [{ stringValue: 'film-a' }] } }, want: { arrayValue: {} } } } },
        { readTime: '2026-12-23T12:00:00Z' },
      ],
    });
    vi.stubGlobal('fetch', fetch);
    expect(await fetchGuestPicks('demo-seanscars', '2027')).toEqual([{ seen: ['film-a'], want: [] }]);
    const [endpoint, init] = fetch.mock.calls[0];
    expect(String(endpoint)).toContain('/demo-seanscars/databases/(default)/documents:runQuery');
    expect(JSON.parse(init.body)).toEqual({
      structuredQuery: {
        from: [{ collectionId: 'watchlists' }],
        select: { fields: [{ fieldPath: 'seen' }, { fieldPath: 'want' }] },
        where: { fieldFilter: { field: { fieldPath: 'seasonHint' }, op: 'EQUAL', value: { stringValue: '2027' } } },
      },
    });
    expect(init.credentials).toBe('omit');
  });

  it('falls back without throwing when the database rejects reads', async () => {
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'demo-seanscars');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    expect(await loadGuestPickOrder()).toEqual(FILMS.map((f) => f.id));
  });

  it('aborts a slow request and falls back to the original order', async () => {
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'demo-seanscars');
    vi.stubGlobal('fetch', vi.fn((_url, init) => new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    })));
    expect(await loadGuestPickOrder(20)).toEqual(FILMS.map((f) => f.id));
  });
});
