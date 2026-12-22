import { useEffect, useRef, useState } from 'react';
import { currentSharemony as show } from '../../data/currentSharemony';
import { EMPTY, FILMS, PAGE_COUNT, parseWatchlist, STORAGE_KEY, type Watchlist } from './watchlist';
import { drawCard, type CardKind } from './watchlistCard';

const ids = FILMS.map((f) => f.id);
/** What the cards show until this visitor has a list of their own. */
const SAMPLE: Watchlist = { ...EMPTY, seen: ids.slice(0, 48).filter((_, i) => i % 3 !== 1), want: ids.slice(0, 40).filter((_, i) => i % 3 === 1) };

function savedList() {
  try {
    return parseWatchlist(localStorage.getItem(STORAGE_KEY));
  } catch {
    return EMPTY;
  }
}

function MiniCard({ list, kind }: { list: Watchlist; kind: CardKind }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current) drawCard(canvas.current, list, kind);
  }, [list, kind]);
  return <div className={`mini-card mini-card--${kind}`}><canvas ref={canvas} width="1080" height="1350" /></div>;
}

/** The homepage's invitation to /watchlist, illustrated with real cards. */
export default function WatchlistPromo() {
  const [mine] = useState(savedList);
  const started = mine.page > 0 || mine.seen.length + mine.want.length > 0;
  const finished = mine.done || mine.page >= PAGE_COUNT;
  return <section className="promo-section" aria-labelledby="promo-heading">
    <div className="shell promo-layout">
      <div className="promo-text">
        <h2 id="promo-heading">How many 2026 movies have you seen?</h2>
        <p>Track the ones you’ve seen, make a watchlist for awards season, and get a card to share. Your picks will help shape the show on {show.day.replace(/^\w+, /, '').replace(/, \d+$/, '')}.</p>
        <a className="solid" href="#/watchlist">{finished ? 'See your watchlist' : started ? 'Keep going' : 'Start your watchlist'}</a>
      </div>
      <a className="promo-cards" href="#/watchlist" tabIndex={-1} aria-hidden="true">
        <MiniCard kind="want" list={mine.want.length ? mine : SAMPLE} />
        <MiniCard kind="seen" list={mine.seen.length ? mine : SAMPLE} />
      </a>
    </div>
  </section>;
}
