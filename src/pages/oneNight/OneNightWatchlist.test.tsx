// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import OneNightWatchlist from './OneNightWatchlist';
import { cardAlt, cardContent } from './watchlistCard';
import {
  EMPTY, FILMS, PAGE_COUNT, STORAGE_KEY, parseWatchlist, pickFilm, rankFor, toggleSeen, toggleTop, toggleWant, visibleFilms,
} from './watchlist';

const [a, b, c, d, e, f] = FILMS.map((film) => film.id);

describe('film list', () => {
  it('has unique ids and titles, and dates in 2026 or none', () => {
    expect(new Set(FILMS.map((x) => x.id)).size).toBe(FILMS.length);
    expect(new Set(FILMS.map((x) => x.title)).size).toBe(FILMS.length);
    for (const film of FILMS) expect(film.released).toMatch(/^(2026-\d{2}-\d{2})?$/);
  });
});

describe('watchlist rules', () => {
  it('keeps seen and want apart', () => {
    const wanted = toggleWant(EMPTY, a);
    const seen = toggleSeen(wanted, a);
    expect(seen).toMatchObject({ seen: [a], want: [] });
    expect(toggleWant(seen, a)).toMatchObject({ seen: [], want: [a] });
  });

  it('stars only seen films, five at most, and unstars an unseen one', () => {
    expect(toggleTop(EMPTY, a).top).toEqual([]);
    let list = [a, b, c, d, e, f].reduce(toggleSeen, EMPTY);
    list = [a, b, c, d, e, f].reduce(toggleTop, list);
    expect(list.top).toEqual([a, b, c, d, e]);
    expect(toggleSeen(list, b).top).toEqual([a, c, d, e]);
  });

  it('survives damaged or outdated saves', () => {
    expect(parseWatchlist('{oops')).toEqual(EMPTY);
    expect(parseWatchlist('[]')).toEqual(EMPTY);
    expect(parseWatchlist(JSON.stringify({ seen: [a, a, 'gone', 3], want: [a, b], top: [b, a], name: 7 })))
      .toEqual({ ...EMPTY, seen: [a], want: [b], top: [a] });
    expect(parseWatchlist(JSON.stringify({ page: 999 })).page).toBe(PAGE_COUNT);
    expect(parseWatchlist(JSON.stringify({ page: -2.5 })).page).toBe(0);
  });

  it('searches without caring about case or punctuation, and sorts undated films last', () => {
    expect(visibleFilms(FILMS, EMPTY, 'all', 'featured', 'spider man').map((x) => x.title)).toContain('Spider-Man: Brand New Day');
    expect(visibleFilms(FILMS, EMPTY, 'all', 'newest', '').at(-1)!.released).toBe('');
  });

  it('picks from the wishlist first, and something new on a second try', () => {
    const list = { ...EMPTY, want: [b, c] };
    expect(pickFilm(FILMS, list, undefined, () => 0)!.id).toBe(b);
    expect(pickFilm(FILMS, list, b, () => 0)!.id).toBe(c);
    expect(pickFilm(FILMS, { ...EMPTY, seen: FILMS.map((x) => x.id) })).toBeNull();
  });
});

describe('card', () => {
  it('describes the seen card and shortens a long wishlist', () => {
    const seen = { ...EMPTY, seen: [a, b], top: [b], name: ' Pat ' };
    expect(cardAlt(seen, 'seen')).toBe(
      `Pat’s 2026 in movies: 2 of ${FILMS.length} movies seen. Rank: ${rankFor(2)}. My favorite: ${FILMS[1].title}.`,
    );
    const want = cardContent({ ...EMPTY, want: FILMS.slice(0, 11).map((x) => x.id) }, 'want');
    expect(want.films).toHaveLength(7);
    expect(want.more).toBe(4);
  });
});

describe('page', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('scrollTo', vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const button = async (label: string) => {
    const host = document.querySelector('[data-theme="one-night"]')!;
    return waitFor(() => {
      const found = [...host.shadowRoot!.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === label);
      if (!found) throw Error(`No button ${label}`);
      return found;
    });
  };

  it('saves a tap and still has it after a reload', async () => {
    const title = FILMS[0].title;
    render(<OneNightWatchlist />);
    fireEvent.click(await button(`Seen: ${title}`));
    expect(parseWatchlist(localStorage.getItem(STORAGE_KEY)).seen).toEqual([a]);
    cleanup();
    render(<OneNightWatchlist />);
    expect((await button(`Seen: ${title}`)).getAttribute('aria-pressed')).toBe('true');
  });

  const root = () => document.querySelector('[data-theme="one-night"]')!.shadowRoot!;
  const tap = async (text: string) => fireEvent.click(await waitFor(() => {
    const found = [...root().querySelectorAll('button')].find((x) => x.textContent === text);
    if (!found) throw Error(`No button ${text}`);
    return found;
  }));
  const heading = () => root().querySelector('#review-heading')?.textContent;
  const saved = () => parseWatchlist(localStorage.getItem(STORAGE_KEY));

  it('offers to skip after three empty pages in a row, and lets them return', async () => {
    render(<OneNightWatchlist />);
    for (let i = 0; i < 3; i++) await tap('None on this page');
    expect(heading()).toBe('Skip to the end?');
    await tap('Keep going');
    expect(heading()).toBe(`Page 4 of ${PAGE_COUNT}`);
    for (let i = 0; i < 3; i++) await tap('None on this page');
    await tap('Skip to the end');
    expect(root().textContent).toContain('That’s a wrap.');
    expect(saved()).toMatchObject({ done: true, page: 6 });
    await tap('Keep reviewing');
    expect(heading()).toBe(`Page 7 of ${PAGE_COUNT}`);
  });

  it('starts the count over when a page has something marked', async () => {
    render(<OneNightWatchlist />);
    await tap('None on this page');
    await tap('None on this page');
    fireEvent.click(await button(`Want to see: ${FILMS[16].title}`));
    await tap('Next page');
    await tap('None on this page');
    await tap('None on this page');
    expect(heading()).toBe(`Page 6 of ${PAGE_COUNT}`);
  });

  it('picks up on the same page after a reload and finishes on the last', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ page: PAGE_COUNT - 1 }));
    render(<OneNightWatchlist />);
    fireEvent.click(await button(`Seen: ${FILMS.at(-1)!.title}`));
    expect(heading()).toBe(`Page ${PAGE_COUNT} of ${PAGE_COUNT}`);
    await tap('Finish');
    expect(saved()).toMatchObject({ done: true, page: PAGE_COUNT });
    expect(root().textContent).toContain('Star your five favorites');
  });

  it('says so when the browser blocks storage', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw Error('blocked'); });
    render(<OneNightWatchlist />);
    fireEvent.click(await button(`Seen: ${FILMS[0].title}`));
    await waitFor(() => expect(document.querySelector('[data-theme="one-night"]')!.shadowRoot!.textContent).toContain('blocking storage'));
  });
});
