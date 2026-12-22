/* What guests sent from /watchlist, checked and tallied for programming the show. */
import films2026 from '../../data/films2026.json';
import type { GuestWatchlist, WithId } from '../types';

export interface GuestPick {
  id: string;
  name: string;
  email: string;
  seen: string[];
  want: string[];
  /** Milliseconds, 0 when unknown. */
  updated: number;
}

export interface FilmTally {
  id: string;
  title: string;
  genre: string;
  /** Names of guests. */
  seen: string[];
  want: string[];
}

export type TallySort = 'seen' | 'want' | 'title';

const byId = new Map(films2026.map((f) => [f.id, f]));
export const filmTitle = (id: string) => byId.get(id)?.title ?? id;

/** This season's lists, newest first. The page is public, so nothing in a record is taken on trust. */
export function readGuestPicks(records: WithId<GuestWatchlist>[], seasonId: string): GuestPick[] {
  const text = (x: unknown) => (typeof x === 'string' ? x.trim() : '');
  const films = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter((id): id is string => byId.has(id)))] : []);
  return records
    .filter((r) => String(r.seasonHint) === seasonId)
    .map((r) => ({ id: r.id, name: text(r.name) || 'No name', email: text(r.email), seen: films(r.seen), want: films(r.want), updated: r.updatedAt?.toMillis?.() ?? 0 }))
    .sort((a, b) => b.updated - a.updated);
}

/** Every film someone marked, with who. Ties go to the other count, then the title. */
export function tallyFilms(picks: GuestPick[], sort: TallySort): FilmTally[] {
  const rows = films2026
    .map(({ id, title, genre }) => ({
      id, title, genre,
      seen: picks.filter((p) => p.seen.includes(id)).map((p) => p.name),
      want: picks.filter((p) => p.want.includes(id)).map((p) => p.name),
    }))
    .filter((f) => f.seen.length + f.want.length > 0);
  const seen = (a: FilmTally, b: FilmTally) => b.seen.length - a.seen.length;
  const want = (a: FilmTally, b: FilmTally) => b.want.length - a.want.length;
  const title = (a: FilmTally, b: FilmTally) => a.title.localeCompare(b.title);
  return rows.sort((a, b) => (sort === 'title' ? title(a, b) : sort === 'seen' ? seen(a, b) || want(a, b) || title(a, b) : want(a, b) || seen(a, b) || title(a, b)));
}
