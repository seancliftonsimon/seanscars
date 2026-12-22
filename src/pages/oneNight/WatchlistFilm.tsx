import { toggleSeen, toggleWant, type WatchFilm, type Watchlist } from './watchlist';

const month = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' });

/** One film with its Seen and Want to see buttons. */
export default function WatchlistFilm({ film, list, change }: {
  film: WatchFilm;
  list: Watchlist;
  change: (next: Watchlist) => void;
}) {
  const seen = list.seen.includes(film.id);
  const want = list.want.includes(film.id);
  return <li className={seen ? 'film is-seen' : 'film'}>
    <div className="film-name"><h3>{film.title}</h3>{film.released && <p>{month.format(new Date(film.released))}</p>}</div>
    <button className="mark" type="button" aria-pressed={seen} aria-label={`Seen: ${film.title}`} onClick={() => change(toggleSeen(list, film.id))}>Seen</button>
    <button className="mark mark-want" type="button" aria-pressed={want} aria-label={`Want to see: ${film.title}`} onClick={() => change(toggleWant(list, film.id))}>Want to see</button>
  </li>;
}
