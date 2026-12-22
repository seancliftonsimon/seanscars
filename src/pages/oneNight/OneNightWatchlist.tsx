import { useState } from 'react';
import watchlistStyles from './OneNightWatchlist.css?inline';
import OneNightLayout from './OneNightLayout';
import WatchlistCard from './WatchlistCard';
import WatchlistFilm from './WatchlistFilm';
import WatchlistReview from './WatchlistReview';
import { useWatchlist } from './useWatchlist';
import {
  FILMS, PAGE_COUNT, pickFilm, rankFor, visibleFilms,
  type FilterKey, type SortKey, type WatchFilm,
} from './watchlist';

/** /watchlist: check off 2026's movies, keep a wishlist, share a card. Saved on this device only. */
export default function OneNightWatchlist() {
  const { list, change, saveFailed } = useWatchlist();
  const [reviewing, setReviewing] = useState(!list.done);
  const [justDone, setJustDone] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sort, setSort] = useState<SortKey>('featured');
  const [query, setQuery] = useState('');
  const [pick, setPick] = useState<WatchFilm | null>(null);

  const films = visibleFilms(FILMS, list, filter, sort, query);
  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: FILMS.length },
    { key: 'seen', label: 'Seen', count: list.seen.length },
    { key: 'want', label: 'Want to see', count: list.want.length },
    { key: 'unmarked', label: 'Unmarked', count: FILMS.length - list.seen.length - list.want.length },
  ];

  function finish() {
    setReviewing(false);
    setJustDone(true);
    setFilter(list.seen.length ? 'seen' : 'all');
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
    : 'Your list is saved in this browser, on this device only.'}</p>;

  return <OneNightLayout page="watchlist" styles={[watchlistStyles]}>
    <div className="photo-hero photo-hero--short photo-hero--cutout">
      <div className="shell hero-content">
        <div className="hero-message">
          <h1>Your 2026 watchlist.</h1>
          <p>Check off what you’ve seen. Save what you haven’t.</p>
        </div>
      </div>
    </div>

    <main id="main" tabIndex={-1}>
      {reviewing ? <>
        <WatchlistReview list={list} change={change} onDone={finish} onFullList={() => { setReviewing(false); window.scrollTo(0, 0); }} />
        <div className="shell review-note">{savedNote}</div>
      </> : <>
      <section className="shell watch-summary" aria-label="Your progress">
        {justDone && <div className="watch-done" role="status">
          <h2>That’s a wrap.</h2>
          <p>{list.seen.length ? 'Star your five favorites below, then get your card.' : 'Nothing seen yet? Pick one below and get started.'}</p>
        </div>}
        <div>
          <p className="watch-count"><strong>{list.seen.length}</strong> of {FILMS.length} seen</p>
          <p className="watch-rank">Your rank: <b>{rankFor(list.seen.length)}</b></p>
          <progress max={FILMS.length} value={list.seen.length} aria-label="Movies seen" />
        </div>
        <div className="watch-actions">
          <button className="solid" type="button" onClick={() => setPick(pickFilm(FILMS, list, pick?.id))}>Pick one for me</button>
          <button className="text-button" type="button" onClick={review}>{list.page >= PAGE_COUNT ? 'Review again' : list.page ? 'Keep reviewing' : 'Go page by page'}</button>
          <a className="teal-link" href="#card-heading">Get your card <span aria-hidden="true">›</span></a>
        </div>
        <p className="watch-pick" role="status">{pick && <>Tonight’s movie: <b>{pick.title}</b></>}</p>
        {savedNote}
      </section>

      <section className="shell" aria-label="Movies">
        <div className="watch-tools">
          <input type="search" aria-label="Search movies" placeholder="Search movies" value={query} onChange={(e) => setQuery(e.target.value)} />
          <label className="watch-sort"><span>Sort by</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="featured">Best known</option>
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
          {films.map((f) => <WatchlistFilm key={f.id} film={f} list={list} change={change} stars />)}
        </ul>
      </section>

      <WatchlistCard list={list} onName={(name) => change({ ...list, name })} />
      </>}
    </main>
  </OneNightLayout>;
}
