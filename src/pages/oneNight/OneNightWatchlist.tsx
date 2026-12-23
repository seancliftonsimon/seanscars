import { useEffect, useRef, useState, type CSSProperties } from 'react';
import watchlistStyles from './OneNightWatchlist.css?inline';
import OneNightLayout from './OneNightLayout';
import WatchlistCard from './WatchlistCard';
import WatchlistFilm from './WatchlistFilm';
import WatchlistReview from './WatchlistReview';
import { useWatchlist } from './useWatchlist';
import { newPicksId, sendPicks } from '../../services/watchlistSubmit';
import { loadGuestPickOrder } from '../../services/watchlistPopularity';
import {
  FILMS, PAGE_COUNT, byGenre, filmsInReviewOrder, hasReviewProgress, pickFilm, visibleFilms,
  type FilterKey, type SortKey, type WatchFilm, type Watchlist,
} from './watchlist';

/** /watchlist: mark 2026's movies seen or want to see, then get a card listing them. Getting the card sends the picks to the planner. */
export default function OneNightWatchlist() {
  const { list, change: store, saveFailed } = useWatchlist();
  const change = (next: Watchlist) => store({ ...next, unsent: next.sent });
  const [reviewing, setReviewing] = useState(!list.done);
  const [justDone, setJustDone] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sort, setSort] = useState<SortKey>('featured');
  const [query, setQuery] = useState('');
  const [pick, setPick] = useState<WatchFilm | null>(null);

  // New visitors receive a fresh ranking once, before their first page appears.
  // Returning visitors retain the original sequence so reloads cannot skip or repeat titles.
  const order = filmsInReviewOrder(FILMS, list.reviewOrder);
  const needsOrder = !list.reviewOrder?.length && !hasReviewProgress(list);
  useEffect(() => {
    if (list.reviewOrder?.length) return;
    let cancelled = false;
    const persist = (ids: string[]) => {
      if (!cancelled) store((now) => now.reviewOrder?.length ? now : {
        ...now,
        reviewOrder: hasReviewProgress(now) ? FILMS.map((f) => f.id) : ids,
      });
    };
    if (hasReviewProgress(list)) persist(FILMS.map((f) => f.id));
    else void loadGuestPickOrder().then(persist, () => persist(FILMS.map((f) => f.id)));
    return () => { cancelled = true; };
  }, [list, store]);

  const seenCount = list.seen.length;
  const wantCount = list.want.length;
  const genres = byGenre(list.seen);
  const summaryRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (justDone) summaryRef.current?.focus({ preventScroll: true });
  }, [justDone]);

  const films = visibleFilms(order, list, filter, sort, query);
  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: FILMS.length },
    { key: 'seen', label: 'Seen', count: list.seen.length },
    { key: 'want', label: 'Want to see', count: list.want.length },
    { key: 'unmarked', label: 'Unmarked', count: FILMS.length - list.seen.length - list.want.length },
  ];

  // Once sent, later changes follow after a pause, including any left over from the last visit.
  useEffect(() => {
    if (!list.sent || !list.unsent) return;
    let stale = false;
    const timer = setTimeout(async () => {
      if (await sendPicks(list.sendId, list) && !stale) store({ ...list, unsent: false });
    }, 2000);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [list, store]);

  async function send(name: string, email: string) {
    const next = { ...list, name, email, sendId: list.sendId || newPicksId() };
    store(next);
    if (!await sendPicks(next.sendId, next)) return false;
    // Films may have been marked while this was on its way.
    store((now) => ({ ...now, sent: true, unsent: now.seen !== next.seen || now.want !== next.want }));
    return true;
  }

  function finish() {
    setReviewing(false);
    setJustDone(true);
    window.scrollTo(0, 0);
  }

  function review() {
    change({ ...list, done: false, page: list.page >= PAGE_COUNT ? 0 : list.page });
    setReviewing(true);
    setJustDone(false);
    window.scrollTo(0, 0);
  }

  const savedNote = <p className="watch-note">{saveFailed
    ? 'This browser is blocking storage, so your list will be lost when you close the page.'
    : list.sent ? 'Your list is saved in this browser. We have your picks too, and any changes you make here are sent to us.'
      : 'Your list is saved in this browser. It’s sent to us only when you get your card.'}</p>;

  return <OneNightLayout page="watchlist" styles={[watchlistStyles]}>
    <div className="photo-hero photo-hero--short photo-hero--cutout">
      <div className="shell hero-content">
        <div className="hero-message">
          <h1>Your 2026 watchlist.</h1>
          <p>Track the 2026 films you’ve seen and make a custom awards season watchlist!</p>
        </div>
      </div>
    </div>

    <main id="main" tabIndex={-1}>
      {needsOrder ? <section className="shell review"><p role="status">Loading movies…</p></section> : reviewing ? <>
        <WatchlistReview list={list} order={order} change={change} onDone={finish} onFullList={() => { setReviewing(false); window.scrollTo(0, 0); }} />
        <div className="shell review-note">{savedNote}</div>
      </> : <>
      <section className="shell watch-summary" aria-labelledby="summary-heading">
        {justDone && seenCount > 0 && <div className="confetti" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.12}s` }} />)}</div>}
        <h2 id="summary-heading" ref={summaryRef} tabIndex={-1}>{seenCount
          ? <>You’ve seen <strong>{seenCount}</strong> {seenCount === 1 ? 'movie' : 'movies'} from 2026!</>
          : 'Your 2026 movie year starts now.'}</h2>
        {/* One orb per movie, on the same column grid in every row, so row lengths compare. */}
        {seenCount > 0 && <ul className="watch-genres" aria-label="By genre" style={{ '--most': genres[0].films.length } as CSSProperties}>
          {genres.map((g, row) => <li key={g.genre}>
            <span>{g.genre}</span> <b>{g.films.length}</b>
            <div className="orbs" aria-hidden="true">{g.films.map((f, i) => <i key={f.id} title={f.title} style={{ animationDelay: `${row * 0.06 + i * 0.03}s` }} />)}</div>
          </li>)}
        </ul>}
        {wantCount > 0 && <p className="watch-next">{seenCount ? 'And ' : ''}<b>{wantCount}</b> {wantCount === 1 ? 'movie' : 'movies'} on your watchlist.</p>}
        {seenCount + wantCount > 0 && <a className="solid watch-cta" href="#card-heading">Get your card</a>}
        <div className="watch-actions">
          <button className="text-button" type="button" onClick={review}>{list.page >= PAGE_COUNT ? 'Review again' : list.page ? 'Keep reviewing' : 'Go page by page'}</button>
          <button className="text-button" type="button" onClick={() => setPick(pickFilm(FILMS, list, pick?.id))}>Pick a movie for tonight</button>
        </div>
        <p className="watch-pick" role="status">{pick && <>Tonight’s movie: <b>{pick.title}</b></>}</p>
        {savedNote}
      </section>

      {seenCount + wantCount > 0 && <WatchlistCard list={list} onSend={send} />}

      <section className="shell watch-list" aria-labelledby="list-heading">
        <h2 id="list-heading">All movies</h2>
        <div className="watch-tools">
          <input type="search" aria-label="Search movies" placeholder="Search movies" value={query} onChange={(e) => setQuery(e.target.value)} />
          <label className="watch-sort"><span>Sort by</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="featured">Popular</option>
              <option value="title">Title</option>
              <option value="newest">Newest</option>
            </select>
          </label>
          <div className="segmented" role="group" aria-label="Show">
            {filters.map((f) => <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>{f.label} <span>{f.count}</span></button>)}
          </div>
        </div>

        {films.length === 0 && <p className="watch-empty">{query ? `No movies match “${query}” here.` : 'Nothing here yet.'}</p>}
        <ul className="films">
          {films.map((f) => <WatchlistFilm key={f.id} film={f} list={list} change={change} />)}
        </ul>
      </section>

      </>}
    </main>
  </OneNightLayout>;
}
