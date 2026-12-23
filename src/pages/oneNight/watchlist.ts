import filmsData from '../../data/films2026.json';

/** Guests' 2026 watchlist. It lives in this browser's localStorage; getting the card also sends the picks (services/watchlistSubmit.ts). */
/** `released` is the US date, or '' when there isn't a confirmed one. */
export type WatchFilm = { id: string; title: string; released: string; genre: string };
/**
 * `page` is the next review page to look at; `done` means they finished or skipped to the end.
 * `sendId` is their record in Firestore, `sent` that it has been saved there, and `unsent` that later changes haven't been.
 */
export type Watchlist = {
  seen: string[]; want: string[]; name: string; email: string; page: number; done: boolean;
  sendId: string; sent: boolean; unsent: boolean;
  /** Stable movie order for this browser. Older saves did not have this field. */
  reviewOrder?: string[];
};
export type SortKey = 'featured' | 'title' | 'newest';
export type FilterKey = 'all' | 'seen' | 'want' | 'unmarked';

/** File order is the default: reach and prestige combined (see the handoff doc). Ids are what browsers save: never change or reuse one. */
export const FILMS: WatchFilm[] = filmsData;
export const PAGE_SIZE = 8;
export const PAGE_COUNT = Math.ceil(FILMS.length / PAGE_SIZE);
/** This many "None on this page" taps in a row and we offer the way out. */
export const NONE_LIMIT = 3;
export const STORAGE_KEY = 'seanscars:watchlist:2026';
export const NAME_LIMIT = 40;
export const EMPTY: Watchlist = { seen: [], want: [], name: '', email: '', page: 0, done: false, sendId: '', sent: false, unsent: false };

const known = new Set(FILMS.map((f) => f.id));
const without = (ids: string[], id: string) => ids.filter((x) => x !== id);

/** Reads whatever was saved, dropping anything malformed or no longer listed. */
export function parseWatchlist(raw: string | null): Watchlist {
  let value: unknown = null;
  try {
    value = JSON.parse(raw ?? 'null');
  } catch {
    // Unreadable: start fresh.
  }
  if (!value || typeof value !== 'object') return EMPTY;
  const saved = value as Record<string, unknown>;
  const ids = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter((id): id is string => known.has(id)))] : []);
  const seen = ids(saved.seen);
  const reviewOrder = ids(saved.reviewOrder);
  return {
    seen,
    want: ids(saved.want).filter((id) => !seen.includes(id)),
    name: typeof saved.name === 'string' ? saved.name.slice(0, NAME_LIMIT) : '',
    email: typeof saved.email === 'string' ? saved.email.slice(0, 200) : '',
    page: Number.isInteger(saved.page) ? Math.min(Math.max(saved.page as number, 0), PAGE_COUNT) : 0,
    done: saved.done === true,
    sendId: typeof saved.sendId === 'string' ? saved.sendId : '',
    sent: saved.sent === true && typeof saved.sendId === 'string' && saved.sendId !== '',
    unsent: saved.unsent === true,
    ...(reviewOrder.length ? { reviewOrder } : {}),
  };
}

/** This browser's saved list, or an empty one when there is none or storage is blocked. */
export function loadWatchlist(): Watchlist {
  try {
    return parseWatchlist(localStorage.getItem(STORAGE_KEY));
  } catch {
    return EMPTY;
  }
}

/** A film is seen or wanted, never both. */
export function toggleSeen(list: Watchlist, id: string): Watchlist {
  return list.seen.includes(id)
    ? { ...list, seen: without(list.seen, id) }
    : { ...list, seen: [...list.seen, id], want: without(list.want, id) };
}

export function toggleWant(list: Watchlist, id: string): Watchlist {
  return list.want.includes(id)
    ? { ...list, want: without(list.want, id) }
    : { ...list, want: [...list.want, id], seen: without(list.seen, id) };
}

/** A previous visitor keeps their paging sequence, including after a reload. New titles are appended. */
export function filmsInReviewOrder(films: WatchFilm[], ids?: string[]): WatchFilm[] {
  if (!ids?.length) return films;
  const byId = new Map(films.map((film) => [film.id, film]));
  const ordered: WatchFilm[] = [];
  for (const id of ids) {
    const film = byId.get(id);
    if (film) {
      ordered.push(film);
      byId.delete(id);
    }
  }
  return [...ordered, ...byId.values()];
}

/** Older saved lists keep their original order rather than skipping/repeating films. */
export function hasReviewProgress(list: Watchlist): boolean {
  return list.page > 0 || list.done || list.sent || list.seen.length > 0 || list.want.length > 0
    || Boolean(list.sendId || list.name || list.email);
}

export type AnonymousPicks = { seen: unknown; want: unknown };

/** Seen count first, then want-to-see; editorial file order breaks remaining ties. */
export function rankByGuestPicks(films: WatchFilm[], picks: AnonymousPicks[]): WatchFilm[] {
  const counts = new Map(films.map((film) => [film.id, { seen: 0, want: 0 }]));
  const filmIds = (value: unknown) => new Set(Array.isArray(value)
    ? value.filter((id): id is string => typeof id === 'string' && counts.has(id)) : []);
  for (const record of picks) {
    const seen = filmIds(record.seen);
    for (const id of seen) counts.get(id)!.seen++;
    for (const id of filmIds(record.want)) {
      // A malformed submission should never count the same film twice for one person.
      if (!seen.has(id)) counts.get(id)!.want++;
    }
  }
  return [...films].sort((a, b) => {
    const x = counts.get(a.id)!;
    const y = counts.get(b.id)!;
    return y.seen - x.seen || y.want - x.want;
  });
}

export const pageFilms = (page: number, films = FILMS) => films.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

/** Moves on from the current review page, finishing after the last one. */
export function nextPage(list: Watchlist): Watchlist {
  const page = Math.min(list.page + 1, PAGE_COUNT);
  return { ...list, page, done: page === PAGE_COUNT };
}

/** The listed films among `ids`, grouped by genre, biggest group first, each group A to Z. */
export function byGenre(ids: string[]): { genre: string; films: WatchFilm[] }[] {
  const groups = new Map<string, WatchFilm[]>();
  for (const film of FILMS) {
    if (ids.includes(film.id)) groups.set(film.genre, [...(groups.get(film.genre) ?? []), film]);
  }
  return [...groups]
    .map(([genre, films]) => ({ genre, films: films.sort(byTitle) }))
    .sort((a, b) => b.films.length - a.films.length);
}

const searchKey = (text: string) =>
  text.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase().replace(/['’]/g, '').replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
const titleKey = (title: string) => searchKey(title).replace(/^(the|an?) /, '');
/** A to Z, ignoring a leading The, A or An, with numbers in order (2 before 10). */
const byTitle = (a: WatchFilm, b: WatchFilm) => titleKey(a.title).localeCompare(titleKey(b.title), 'en', { numeric: true });

export function visibleFilms(films: WatchFilm[], list: Watchlist, filter: FilterKey, sort: SortKey, query: string): WatchFilm[] {
  const words = searchKey(query);
  const shown = films.filter((f) => {
    if (words && !searchKey(f.title).includes(words)) return false;
    if (filter === 'seen') return list.seen.includes(f.id);
    if (filter === 'want') return list.want.includes(f.id);
    if (filter === 'unmarked') return !list.seen.includes(f.id) && !list.want.includes(f.id);
    return true;
  });
  if (sort === 'title') shown.sort(byTitle);
  if (sort === 'newest') shown.sort((a, b) => b.released.localeCompare(a.released));
  return shown;
}

/** Something to watch tonight: from the wishlist if there is one, else anything unseen. */
export function pickFilm(films: WatchFilm[], list: Watchlist, avoid?: string, random = Math.random): WatchFilm | null {
  const wanted = films.filter((f) => list.want.includes(f.id));
  const pool = wanted.length ? wanted : films.filter((f) => !list.seen.includes(f.id));
  const fresh = pool.length > 1 ? pool.filter((f) => f.id !== avoid) : pool;
  return fresh[Math.floor(random() * fresh.length)] ?? null;
}
