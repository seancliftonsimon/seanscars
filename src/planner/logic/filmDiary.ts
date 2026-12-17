import type { Film, WithId } from '../types';

export type DiaryFilm = { title: string; year: number; rating?: number; watched?: string; reviews: string[] };
export type FilmSort = 'title' | 'rating' | 'watched';
export type PoolFilm = WithId<Film> & { diary?: DiaryFilm; local?: boolean };
const alias = new Map([['you me and tuscany', 'you me tuscany']]);
export function filmTitleKey(title: string) {
  const key = title.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
    .replace(/['’]/g, '').replace(/[^\p{Letter}\p{Number}]+/gu, ' ').trim();
  return alias.get(key) ?? key;
}
export const diaryKey = (season: string) => `seanscars:letterboxd:v1:${season}`;

export function parseFilmDiary(text: string): DiaryFilm[] {
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1 ||
      !('films' in value) || !Array.isArray(value.films) || value.films.length > 3000) throw Error('Not a Film Pool import file.');
  return value.films.map((row: unknown) => {
    if (!row || typeof row !== 'object') throw Error('Invalid film entry.');
    const { title, year, rating, watched, reviews } = row as Partial<DiaryFilm>;
    if (typeof title !== 'string' || !title.trim() || title.length > 500 || typeof year !== 'number' || !Number.isInteger(year) ||
        (rating !== undefined && (typeof rating !== 'number' || rating < 0.5 || rating > 5 || !Number.isInteger(rating * 2))) ||
        (watched !== undefined && (typeof watched !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(watched) ||
          !Number.isFinite(Date.parse(watched)) || new Date(watched).toISOString().slice(0, 10) !== watched)) ||
        !Array.isArray(reviews) || !reviews.every((review: unknown) => typeof review === 'string')) throw Error('Invalid film entry.');
    return { title: title.trim(), year, rating, watched, reviews };
  });
}

export function loadFilmDiary(season: string): DiaryFilm[] {
  try {
    const raw = localStorage.getItem(diaryKey(season));
    return raw ? parseFilmDiary(raw) : [];
  } catch { return []; }
}

export function mergeFilmDiary(films: WithId<Film>[], diary: DiaryFilm[], releaseYear: number): PoolFilm[] {
  const byTitle = new Map<string, DiaryFilm[]>();
  for (const entry of diary) {
    const key = filmTitleKey(entry.title);
    byTitle.set(key, [...(byTitle.get(key) ?? []), entry]);
  }
  const shared = new Set(films.map(f => filmTitleKey(f.title)));
  const additions: PoolFilm[] = [];
  for (const [key, rows] of byTitle) {
    const current = rows.filter(row => row.year === releaseYear);
    if (shared.has(key) || current.length !== 1) continue;
    const entry = current[0];
    additions.push({ id: `local-film-${key}`, title: entry.title, seen: true, eligible: false, onBallot: false, local: true, diary: entry });
  }
  return [...films.map(f => {
    const rows = byTitle.get(filmTitleKey(f.title));
    const thisYear = rows?.filter(row => row.year === releaseYear);
    const entry = thisYear?.length === 1 ? thisYear[0] : rows?.length === 1 ? rows[0] : undefined;
    return entry ? { ...f, seen: true, diary: entry } : f;
  }), ...additions];
}

export function compareFilms(a: PoolFilm, b: PoolFilm, sort: FilmSort) {
  const rating = (b.diary?.rating ?? -1) - (a.diary?.rating ?? -1);
  const watched = (b.diary?.watched ?? '').localeCompare(a.diary?.watched ?? '');
  return (sort === 'rating' ? rating || watched : sort === 'watched' ? watched || rating : 0) || a.title.localeCompare(b.title);
}
