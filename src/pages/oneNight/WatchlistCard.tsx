import { useEffect, useMemo, useState } from 'react';
import { cardAlt, drawCard, type CardKind } from './watchlistCard';
import type { Watchlist } from './watchlist';
import WatchlistSendForm from './WatchlistSendForm';

interface Props {
  list: Watchlist;
  onSend: (name: string, email: string) => Promise<boolean>;
}

/** The shareable picture: name first, then a live preview to Share (where the device can) or Save. */
export default function WatchlistCard({ list, onSend }: Props) {
  // Until the picks are sent; `skipped` covers a send that failed, for this visit only.
  const [skipped, setSkipped] = useState(false);
  const [editing, setEditing] = useState(false);
  const locked = !list.sent && !skipped;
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
          file: new File([blob], kind === 'seen' ? 'my-2026-in-movies.png' : 'my-2026-watchlist.png', { type: 'image/png' }),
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
        <h2 id="card-heading" tabIndex={-1}>Your card</h2>
        <p className="card-intro">{locked ? 'Tell us who you are to get the whole thing.' : 'Every movie on your list, in one picture to keep or send.'}</p>
        {locked || editing ? <WatchlistSendForm name={list.name} email={list.email} onSkip={() => { setSkipped(true); setEditing(false); }} onSend={async (name, email) => {
          const ok = await onSend(name, email);
          if (ok) setEditing(false);
          return ok;
        }} /> : <>
        <div className="segmented" role="group" aria-label="Card">
          <button type="button" aria-pressed={kind === 'seen'} onClick={() => setKind('seen')}>What I’ve seen</button>
          <button type="button" aria-pressed={kind === 'want'} onClick={() => setKind('want')}>My watchlist</button>
        </div>
        <div className="card-actions">
          {canShare && <button className="solid" type="button" onClick={share}>Share card</button>}
          {image && <a className={canShare ? 'teal-link' : 'solid'} href={image.url} download={image.file.name}>Save image</a>}
        </div>
        <p role="status">{message}</p>
        <button className="text-button" type="button" onClick={() => setEditing(true)}>{list.sent ? 'Change name or email' : 'Send your picks'}</button>
        </>}
      </div>
      <div className={locked ? 'card-preview card-preview--locked' : 'card-preview'}>
        {image && <img src={image.url} alt={locked ? 'The top of your card, with the rest torn off.' : cardAlt(list, kind)} />}
      </div>
    </div>
  </section>;
}
