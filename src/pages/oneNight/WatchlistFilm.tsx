import { TOP_LIMIT, toggleSeen, toggleTop, toggleWant, type WatchFilm, type Watchlist } from './watchlist';

const month = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' });

/** One film with its Seen and Want to see buttons, plus the top-five star in the full list. */
export default function WatchlistFilm({ film, list, change, stars = false }: {
  film: WatchFilm;
  list: Watchlist;
  change: (next: Watchlist) => void;
  stars?: boolean;
}) {
  const seen = list.seen.includes(film.id);
  const want = list.want.includes(film.id);
  const top = list.top.includes(film.id);
  const full = list.top.length >= TOP_LIMIT && !top;
  return <li className={seen ? 'film is-seen' : 'film'}>
    <div className="film-name"><h3>{film.title}</h3>{film.released && <p>{month.format(new Date(film.released))}</p>}</div>
    {stars && seen && <button className="star" type="button" aria-pressed={top} disabled={full}
      aria-label={`Top five: ${film.title}`} title={full ? 'Your top five is full' : 'Top five'}
      onClick={() => change(toggleTop(list, film.id))}>{top ? '★' : '☆'}</button>}
    <button className="mark" type="button" aria-pressed={seen} aria-label={`Seen: ${film.title}`} onClick={() => change(toggleSeen(list, film.id))}>Seen</button>
    <button className="mark mark-want" type="button" aria-pressed={want} aria-label={`Want to see: ${film.title}`} onClick={() => change(toggleWant(list, film.id))}>Want to see</button>
  </li>;
}
