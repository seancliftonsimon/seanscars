// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';

const send = vi.hoisted(() => vi.fn<(id: string, picks: unknown) => Promise<boolean>>());
vi.mock('../../services/watchlistSubmit', () => ({ newPicksId: () => 'mine', sendPicks: send }));

import OneNightWatchlist from './OneNightWatchlist';
import { cardAlt, cardContent, toColumns, wrap } from './watchlistCard';
import {
  EMPTY, FILMS, PAGE_COUNT, STORAGE_KEY, byGenre, parseWatchlist, pickFilm, toggleSeen, toggleWant, visibleFilms,
} from './watchlist';

const [a, b, c] = FILMS.map((film) => film.id);

describe('film list', () => {
  it('has unique ids and titles, and dates in 2026 or none', () => {
    expect(new Set(FILMS.map((x) => x.id)).size).toBe(FILMS.length);
    expect(new Set(FILMS.map((x) => x.title)).size).toBe(FILMS.length);
    for (const film of FILMS) expect(film.released).toMatch(/^(2026-\d{2}-\d{2})?$/);
    for (const film of FILMS) expect(film.genre).toBeTruthy();
  });
});

describe('watchlist rules', () => {
  it('keeps seen and want apart', () => {
    const wanted = toggleWant(EMPTY, a);
    const seen = toggleSeen(wanted, a);
    expect(seen).toMatchObject({ seen: [a], want: [] });
    expect(toggleWant(seen, a)).toMatchObject({ seen: [], want: [a] });
  });

  it('survives damaged or outdated saves', () => {
    expect(parseWatchlist('{oops')).toEqual(EMPTY);
    expect(parseWatchlist('[]')).toEqual(EMPTY);
    expect(parseWatchlist(JSON.stringify({ seen: [a, a, 'gone', 3], want: [a, b], top: [b, a], name: 7 })))
      .toEqual({ ...EMPTY, seen: [a], want: [b] });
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
  it('names every film, grouped by genre', () => {
    const all = FILMS.map((x) => x.id);
    for (const kind of ['seen', 'want'] as const) {
      const groups = cardContent({ ...EMPTY, [kind]: all }, kind).groups;
      expect(groups.flatMap((g) => g.films)).toHaveLength(FILMS.length);
      expect(groups.map((g) => g.films.length)).toEqual(groups.map((g) => g.films.length).sort((x, y) => y - x));
      for (const g of groups) {
        const titles = g.films.map((f) => f.title);
        expect(visibleFilms(g.films, EMPTY, 'all', 'title', '').map((f) => f.title)).toEqual(titles);
      }
    }
    expect(byGenre([])).toEqual([]);
    expect(cardAlt({ ...EMPTY, seen: [a], name: ' Pat ' }, 'seen')).toBe(
      `Pat’s 2026 in movies: 1 movie seen. ${FILMS[0].genre}: ${FILMS[0].title}.`,
    );
  });

  it('wraps long titles without losing words', () => {
    const title = 'Teenage Sex and Death at Camp Miasma';
    const lines = wrap(title, 12, (text) => text.length);
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.join(' ')).toBe(title);
  });

  it('keeps every block in order, within the columns, and no heading stranded', () => {
    const blocks = Array.from({ length: 40 }, (_, i) => ({ heading: i % 9 === 0, lines: [String(i)], height: i % 9 === 0 ? 60 : 30 }));
    for (const count of [1, 2, 3]) {
      const columns = toColumns(blocks, count);
      expect(columns.length).toBeLessThanOrEqual(count);
      expect(columns.flat()).toEqual(blocks);
      for (const column of columns) expect(column.at(-1)!.heading).toBe(false);
    }
  });
});

describe('page', () => {
  beforeEach(() => {
    localStorage.clear();
    send.mockReset().mockResolvedValue(true);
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
    expect(root().textContent).toContain('Your 2026 movie year starts now.');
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
    expect(root().textContent).toContain('You’ve seen 1 movie from 2026!');
    expect(root().querySelectorAll('.watch-genres .orbs i')).toHaveLength(1);
  });

  const enter = (name: string, value: string) => fireEvent.change(root().querySelector(`input[name=${name}]`)!, { target: { value } });
  const finished = () => localStorage.setItem(STORAGE_KEY, JSON.stringify({ seen: [a], want: [b], page: 1, done: true }));

  it('unlocks the card once the name and picks are sent, email optional', async () => {
    finished();
    render(<OneNightWatchlist />);
    enter('name', '  ');
    await tap('Get your card');
    expect(send).not.toHaveBeenCalled();
    enter('name', ' Pat ');
    await tap('Get your card');
    await tap('Change name or email');
    expect(send).toHaveBeenCalledWith('mine', expect.objectContaining({ name: 'Pat', email: '', seen: [a], want: [b] }));
    expect(saved()).toMatchObject({ name: 'Pat', sendId: 'mine', sent: true, unsent: false });
  });

  it('still gives the card when sending fails', async () => {
    send.mockResolvedValue(false);
    finished();
    render(<OneNightWatchlist />);
    enter('name', 'Pat');
    await tap('Get your card');
    await tap('Get my card anyway');
    await tap('My watchlist');
    expect(saved().sent).toBe(false);
  });

  it('sends later changes to the same record', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ seen: [a], name: 'Pat', done: true, sendId: 'mine', sent: true }));
    render(<OneNightWatchlist />);
    fireEvent.click(await button(`Seen: ${FILMS[1].title}`));
    expect(saved().unsent).toBe(true);
    await waitFor(() => expect(saved().unsent).toBe(false), { timeout: 4000 });
    expect(send).toHaveBeenCalledExactlyOnceWith('mine', expect.objectContaining({ seen: [a, b] }));
  });

  it('says so when the browser blocks storage', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw Error('blocked'); });
    render(<OneNightWatchlist />);
    fireEvent.click(await button(`Seen: ${FILMS[0].title}`));
    await waitFor(() => expect(document.querySelector('[data-theme="one-night"]')!.shadowRoot!.textContent).toContain('blocking storage'));
  });
});
