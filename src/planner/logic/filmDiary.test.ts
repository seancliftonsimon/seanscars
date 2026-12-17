import { describe, expect, it } from 'vitest';
import { compareFilms, mergeFilmDiary, parseFilmDiary } from './filmDiary';

describe('private film diary', () => {
  const base = [
    { id: 'tuscany', title: 'You, Me, and Tuscany', seen: false, eligible: true, onBallot: true },
    { id: 'unwatched', title: 'A wishlist film', seen: false, eligible: true, onBallot: false },
  ];
  const contents = [
    { title: 'You, Me & Tuscany', year: 2026, rating: 4.5, watched: '2026-03-04', reviews: ['A private review.'] },
    { title: 'A new film', year: 2026, rating: 3, watched: '2026-06-04', reviews: [] },
    { title: 'A revival', year: 1982, rating: 5, watched: '2026-06-05', reviews: [] },
    { title: 'No date', year: 2026, rating: 2.5, reviews: [] },
  ];
  it('overlays the existing film without changing its ballot state or source data', () => {
    const rows = mergeFilmDiary(base, contents, 2026);
    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatchObject({ id: 'tuscany', seen: true, onBallot: true, diary: contents[0] });
    expect(base[0].seen).toBe(false);
    expect(rows.find(r => r.title === 'A new film')).toMatchObject({ local: true, onBallot: false });
    expect(rows.some(r => r.title === 'A revival')).toBe(false);
  });
  it('sorts by rating or viewing date, putting missing values last', () => {
    const rows = mergeFilmDiary(base, contents, 2026);
    expect(rows.sort((a, b) => compareFilms(a, b, 'rating')).map(r => r.title)).toEqual(['You, Me, and Tuscany', 'A new film', 'No date', 'A wishlist film']);
    expect(rows.sort((a, b) => compareFilms(a, b, 'watched')).map(r => r.title)).toEqual(['A new film', 'You, Me, and Tuscany', 'No date', 'A wishlist film']);
  });
  it('validates star scale and calendar dates before updating local storage', () => {
    const json = (rating: number, watched: string) => JSON.stringify({ version: 1, films: [{ title: 'Film', year: 2026, reviews: [], rating, watched }] });
    expect(parseFilmDiary(json(3.5, '2026-05-01'))[0].rating).toBe(3.5);
    expect(() => parseFilmDiary(json(3.4, '2026-05-01'))).toThrow();
    expect(() => parseFilmDiary(json(4, '2026-02-30'))).toThrow();
  });
});
