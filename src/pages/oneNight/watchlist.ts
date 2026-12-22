import filmsData from '../../data/films2026.json';

/** Guests' 2026 watchlist. It lives only in this browser's localStorage. */
/** `released` is the US date, or '' when there isn't a confirmed one. */
export type WatchFilm = { id: string; title: string; released: string };
/** `page` is the next review page to look at; `done` means they finished or skipped to the end. */
export type Watchlist = { seen: string[]; want: string[]; top: string[]; name: string; page: number; done: boolean };
export type SortKey = 'featured' | 'title' | 'newest';
export type FilterKey = 'all' | 'seen' | 'want' | 'unmarked';

/** File order is the default: roughly best known first. Ids are what browsers save: never change or reuse one. */
export const FILMS: WatchFilm[] = filmsData;
export const TOP_LIMIT = 5;
export const PAGE_SIZE = 8;
export const PAGE_COUNT = Math.ceil(FILMS.length / PAGE_SIZE);
/** This many "None on this page" taps in a row and we offer the way out. */
export const NONE_LIMIT = 3;
export const STORAGE_KEY = 'seanscars:watchlist:2026';
export const EMPTY: Watchlist = { seen: [], want: [], top: [], name: '', page: 0, done: false };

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
  return {
    seen,
    want: ids(saved.want).filter((id) => !seen.includes(id)),
    top: ids(saved.top).filter((id) => seen.includes(id)).slice(0, TOP_LIMIT),
    name: typeof saved.name === 'string' ? saved.name.slice(0, 30) : '',
    page: Number.isInteger(saved.page) ? Math.min(Math.max(saved.page as number, 0), PAGE_COUNT) : 0,
    done: saved.done === true,
  };
}

/** A film is seen or wanted, never both; un-seeing it drops it from the top five. */
export function toggleSeen(list: Watchlist, id: string): Watchlist {
  return list.seen.includes(id)
    ? { ...list, seen: without(list.seen, id), top: without(list.top, id) }
    : { ...list, seen: [...list.seen, id], want: without(list.want, id) };
}

export function toggleWant(list: Watchlist, id: string): Watchlist {
  return list.want.includes(id)
    ? { ...list, want: without(list.want, id) }
    : { ...list, want: [...list.want, id], seen: without(list.seen, id), top: without(list.top, id) };
}

export function toggleTop(list: Watchlist, id: string): Watchlist {
  if (list.top.includes(id)) return { ...list, top: without(list.top, id) };
  if (!list.seen.includes(id) || list.top.length >= TOP_LIMIT) return list;
  return { ...list, top: [...list.top, id] };
}

export const pageFilms = (page: number) => FILMS.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

/** Moves on from the current review page, finishing after the last one. */
export function nextPage(list: Watchlist): Watchlist {
  const page = Math.min(list.page + 1, PAGE_COUNT);
  return { ...list, page, done: page === PAGE_COUNT };
}

const RANKS: [number, string][] = [
  [150, 'Please Go Outside'],
  [100, 'Seancademy Member'],
  [70, 'Auteur'],
  [45, 'Leading Role'],
  [25, 'Supporting Role'],
  [10, 'Featured Extra'],
  [1, 'Seat Filler'],
  [0, 'Still Parking the Car'],
];
export const rankFor = (seen: number) => RANKS.find(([min]) => seen >= min)![1];

const searchKey = (text: string) =>
  text.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase().replace(/['’]/g, '').replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
const titleKey = (title: string) => searchKey(title).replace(/^(the|an?) /, '');

export function visibleFilms(films: WatchFilm[], list: Watchlist, filter: FilterKey, sort: SortKey, query: string): WatchFilm[] {
  const words = searchKey(query);
  const shown = films.filter((f) => {
    if (words && !searchKey(f.title).includes(words)) return false;
    if (filter === 'seen') return list.seen.includes(f.id);
    if (filter === 'want') return list.want.includes(f.id);
    if (filter === 'unmarked') return !list.seen.includes(f.id) && !list.want.includes(f.id);
    return true;
  });
  if (sort === 'title') shown.sort((a, b) => titleKey(a.title).localeCompare(titleKey(b.title), 'en', { numeric: true }));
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
