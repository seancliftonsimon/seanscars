import { useState } from 'react';
import watchlistStyles from './OneNightWatchlist.css?inline';
import OneNightLayout from './OneNightLayout';
import WatchlistCard from './WatchlistCard';
import { useWatchlist } from './useWatchlist';
import {
  FILMS, TOP_LIMIT, pickFilm, rankFor, toggleSeen, toggleTop, toggleWant, visibleFilms,
  type FilterKey, type SortKey, type WatchFilm,
} from './watchlist';

const month = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' });

/** /watchlist: check off 2026's movies, keep a wishlist, share a card. Saved on this device only. */
export default function OneNightWatchlist() {
  const { list, change, saveFailed } = useWatchlist();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sort, setSort] = useState<SortKey>('featured');
  const [query, setQuery] = useState('');
  const [pick, setPick] = useState<WatchFilm | null>(null);

  const films = visibleFilms(FILMS, list, filter, sort, query);
  const topFull = list.top.length >= TOP_LIMIT;
  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: FILMS.length },
    { key: 'seen', label: 'Seen', count: list.seen.length },
    { key: 'want', label: 'Want to see', count: list.want.length },
    { key: 'unmarked', label: 'Unmarked', count: FILMS.length - list.seen.length - list.want.length },
  ];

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
      <section className="shell watch-summary" aria-label="Your progress">
        <div>
          <p className="watch-count"><strong>{list.seen.length}</strong> of {FILMS.length} seen</p>
          <p className="watch-rank">Your rank: <b>{rankFor(list.seen.length)}</b></p>
          <progress max={FILMS.length} value={list.seen.length} aria-label="Movies seen" />
        </div>
        <div className="watch-actions">
          <button className="solid" type="button" onClick={() => setPick(pickFilm(FILMS, list, pick?.id))}>Pick one for me</button>
          <a className="teal-link" href="#card-heading">Get your card <span aria-hidden="true">›</span></a>
        </div>
        <p className="watch-pick" role="status">{pick && <>Tonight’s movie: <b>{pick.title}</b></>}</p>
        <p className="watch-note">{saveFailed
          ? 'This browser is blocking storage, so your list will be lost when you close the page.'
          : 'Your list is saved in this browser, on this device only.'}</p>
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
          {films.map((f) => {
            const seen = list.seen.includes(f.id);
            const want = list.want.includes(f.id);
            const top = list.top.includes(f.id);
            return <li key={f.id} className={seen ? 'film is-seen' : 'film'}>
              <div className="film-name"><h3>{f.title}</h3>{f.released && <p>{month.format(new Date(f.released))}</p>}</div>
              {seen && <button className="star" type="button" aria-pressed={top} disabled={topFull && !top}
                aria-label={`Top five: ${f.title}`} title={topFull && !top ? 'Your top five is full' : 'Top five'}
                onClick={() => change(toggleTop(list, f.id))}>{top ? '★' : '☆'}</button>}
              <button className="mark" type="button" aria-pressed={seen} aria-label={`Seen: ${f.title}`} onClick={() => change(toggleSeen(list, f.id))}>Seen</button>
              <button className="mark" type="button" aria-pressed={want} aria-label={`Want to see: ${f.title}`} onClick={() => change(toggleWant(list, f.id))}>Want</button>
            </li>;
          })}
        </ul>
      </section>

      <WatchlistCard list={list} onName={(name) => change({ ...list, name })} />
    </main>
  </OneNightLayout>;
}
