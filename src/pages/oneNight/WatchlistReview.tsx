import { useEffect, useRef, useState } from 'react';
import WatchlistFilm from './WatchlistFilm';
import { NONE_LIMIT, PAGE_COUNT, nextPage, pageFilms, type WatchFilm, type Watchlist } from './watchlist';

/** Goes through the films a page at a time, best known first, and offers a way out after a dry spell. */
export default function WatchlistReview({ list, order, change, onDone, onFullList }: {
  list: Watchlist;
  order: WatchFilm[];
  change: (next: Watchlist) => void;
  onDone: () => void;
  onFullList: () => void;
}) {
  const [noneInARow, setNoneInARow] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const page = Math.min(list.page, PAGE_COUNT - 1);
  const films = pageFilms(page, order);
  const marked = films.some((f) => list.seen.includes(f.id) || list.want.includes(f.id));
  const offerSkip = noneInARow >= NONE_LIMIT;

  // Start each page (and the skip offer) from its top, for eyes and screen readers alike.
  const place = `${page} ${offerSkip}`;
  const lastPlace = useRef(place);
  useEffect(() => {
    if (lastPlace.current === place) return;
    lastPlace.current = place;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: 'start' });
  }, [place]);

  function advance() {
    const next = nextPage(list);
    setNoneInARow(marked ? 0 : noneInARow + 1);
    change(next);
    if (next.done) onDone();
  }

  return <section className="shell review" aria-labelledby="review-heading">
    <div className="review-top">
      <h2 id="review-heading" ref={heading} tabIndex={-1}>{offerSkip ? 'Skip to the end?' : `Page ${page + 1} of ${PAGE_COUNT}`}</h2>
      <p>{list.seen.length} seen · {list.want.length} to see</p>
      <progress max={PAGE_COUNT} value={page} aria-label="Pages reviewed" />
    </div>

    {offerSkip ? <div className="review-skip">
      <p>That’s {NONE_LIMIT} pages in a row with nothing to mark.</p>
      <div className="review-nav">
        <button className="outline-button" type="button" onClick={() => setNoneInARow(0)}>Keep going</button>
        <button className="solid" type="button" onClick={() => { change({ ...list, done: true }); onDone(); }}>Skip to the end</button>
      </div>
    </div> : <>
      <ul className="films films--review">
        {films.map((f) => <WatchlistFilm key={f.id} film={f} list={list} change={change} />)}
      </ul>
      <div className="review-nav review-nav--stuck">
        <button className="outline-button" type="button" disabled={page === 0} onClick={() => { setNoneInARow(0); change({ ...list, page: page - 1 }); }}>Back</button>
        <button className="solid" type="button" onClick={advance}>{!marked ? 'None on this page' : page === PAGE_COUNT - 1 ? 'Finish' : 'Next page'}</button>
      </div>
    </>}
    <button className="text-button" type="button" onClick={onFullList}>See the full list instead</button>
  </section>;
}
