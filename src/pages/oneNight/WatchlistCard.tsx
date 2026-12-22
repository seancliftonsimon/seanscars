import { useEffect, useMemo, useState } from 'react';
import { CARD_HEIGHT, CARD_WIDTH, cardAlt, drawCard, type CardKind } from './watchlistCard';
import type { Watchlist } from './watchlist';

/** The shareable picture: a live preview, then Share (where the device can) or Save. */
export default function WatchlistCard({ list, onName }: { list: Watchlist; onName: (name: string) => void }) {
  const [kind, setKind] = useState<CardKind>('seen');
  const [image, setImage] = useState<{ url: string; file: File } | null>(null);
  const [message, setMessage] = useState('');

  // Drawn ahead of time: phones only open the share sheet straight from a tap.
  // The short wait keeps a run of quick taps from redrawing the card each time.
  useEffect(() => {
    let stale = false;
    const timer = setTimeout(() => {
      const canvas = document.createElement('canvas');
      drawCard(canvas, list, kind);
      canvas.toBlob((blob) => {
        if (!blob || stale) return;
        setImage({
          url: URL.createObjectURL(blob),
          file: new File([blob], kind === 'seen' ? 'my-2026-in-movies.png' : 'my-2026-wishlist.png', { type: 'image/png' }),
        });
      }, 'image/png');
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [list, kind]);

  // Each picture is released only once a newer one has replaced it.
  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.url);
  }, [image]);

  const canShare = useMemo(() => {
    try {
      return !!image && !!navigator.canShare?.({ files: [image.file] });
    } catch {
      return false;
    }
  }, [image]);

  async function share() {
    if (!image) return;
    setMessage('');
    try {
      await navigator.share({ files: [image.file] });
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setMessage('Sharing didn’t work. Save the image instead.');
    }
  }

  return <section className="watch-card-section" aria-labelledby="card-heading">
    <div className="shell watch-card-layout">
      <div>
        <h2 id="card-heading" tabIndex={-1}>Share your card</h2>
        <p className="card-intro">Star up to five favorites and they’ll appear on your card.</p>
        <div className="segmented" role="group" aria-label="Card">
          <button type="button" aria-pressed={kind === 'seen'} onClick={() => setKind('seen')}>What I’ve seen</button>
          <button type="button" aria-pressed={kind === 'want'} onClick={() => setKind('want')}>My wishlist</button>
        </div>
        <label className="card-name">
          <span>First name (optional)</span>
          <input type="text" maxLength={30} autoComplete="given-name" value={list.name} onChange={(e) => onName(e.target.value)} />
        </label>
        <div className="card-actions">
          {canShare && <button className="solid" type="button" onClick={share}>Share card</button>}
          {image && <a className={canShare ? 'teal-link' : 'solid'} href={image.url} download={image.file.name}>Save image</a>}
        </div>
        <p role="status">{message}</p>
      </div>
      <div className="card-preview" style={{ aspectRatio: `${CARD_WIDTH} / ${CARD_HEIGHT}` }}>
        {image && <img src={image.url} alt={cardAlt(list, kind)} width={CARD_WIDTH} height={CARD_HEIGHT} />}
      </div>
    </div>
  </section>;
}
