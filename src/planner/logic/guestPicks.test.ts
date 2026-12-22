import { describe, expect, it } from 'vitest';
import films2026 from '../../data/films2026.json';
import type { GuestWatchlist, WithId } from '../types';
import { readGuestPicks, tallyFilms } from './guestPicks';

const [a, b, c] = films2026.map((f) => f.id);
const record = (over: Partial<Record<keyof GuestWatchlist | 'id', unknown>>) =>
  ({ id: 'x', name: 'Pat', email: '', seen: [], want: [], source: 'site', seasonHint: '2027', updatedAt: null, ...over }) as unknown as WithId<GuestWatchlist>;

describe('readGuestPicks', () => {
  it('keeps this season, newest first, and drops anything malformed', () => {
    const picks = readGuestPicks([
      record({ id: 'old', seen: [a, a, 'nope', 4], want: 'x', name: 9, updatedAt: { toMillis: () => 1 } }),
      record({ id: 'new', updatedAt: { toMillis: () => 2 } }),
      record({ id: 'other', seasonHint: '2028' }),
    ], '2027');
    expect(picks.map((p) => p.id)).toEqual(['new', 'old']);
    expect(picks[1]).toMatchObject({ name: 'No name', seen: [a], want: [] });
  });
});

describe('tallyFilms', () => {
  it('counts and names guests per film, in the chosen order', () => {
    const picks = readGuestPicks([
      record({ id: '1', name: 'Pat', seen: [a, b], want: [c] }),
      record({ id: '2', name: 'Sam', seen: [b], want: [c] }),
    ], '2027');
    expect(tallyFilms(picks, 'seen').map((f) => [f.id, f.seen.length, f.want.length])).toEqual([[b, 2, 0], [a, 1, 0], [c, 0, 2]]);
    expect(tallyFilms(picks, 'want')[0]).toMatchObject({ id: c, want: ['Pat', 'Sam'] });
  });
});
