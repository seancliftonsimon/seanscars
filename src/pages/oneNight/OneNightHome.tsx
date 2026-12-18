import { useEffect, useRef, useState } from 'react';
import heroImage from './hero-host.webp';
import OneNightLayout from './OneNightLayout';
import EveningTimeline from './EveningTimeline';
import { currentSharemony as show } from '../../data/currentSharemony';

/** The 2027 homepage: hero, the invitation's facts, the evening, presenting. */
export default function OneNightHome() {
  const [photo, setPhoto] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo);
  }, [photo]);

  return <OneNightLayout
    page="home"
    footerExtra={<button type="button" onClick={() => dialog.current?.showModal()}>Preview your photo</button>}
  >
    <div className={photo ? 'photo-hero photo-hero--home' : 'photo-hero photo-hero--home photo-hero--cutout'}>
      <img className="slot-image" src={photo ?? heroImage} alt={photo ? 'Your photo preview.' : 'A man in a black turtleneck eyeing a tiny gold award statuette pinched between two fingers.'} decoding="async" width="850" height="498" />
      <main id="main" tabIndex={-1} className="shell hero-content">
        <div className="hero-message">
          <h1>Revolutionizing movies.</h1>
          <p>One little award at a time.</p>
          <a className="solid" href="#/rsvp">RSVP</a>
        </div>
      </main>
    </div>

    <section className="start shell" aria-labelledby="invite-heading">
      <h2 id="invite-heading">You and a guest are cordially invited</h2>
      <p className="intro">to the Seanscars at the 7th Annual Award Sharemony.</p>
      <div className="steps">
        <article>
          <span className="round-icon"><svg aria-hidden="true" viewBox="0 0 64 74"><rect x="8" y="13" width="48" height="50" rx="4" fill="currentColor"/><path d="M8 27h48" stroke="#00b28b" strokeWidth="3.4"/><path d="M20 8v11M44 8v11" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/><circle cx="22" cy="40" r="3.2" fill="#00b28b"/><circle cx="32" cy="40" r="3.2" fill="#00b28b"/><circle cx="42" cy="40" r="3.2" fill="#00b28b"/><circle cx="22" cy="51" r="3.2" fill="#00b28b"/><circle cx="32" cy="51" r="3.2" fill="#00b28b"/></svg></span>
          <h3>Saturday</h3>
          <p>February 20, 2027</p>
        </article>
        <article>
          <span className="round-icon"><svg aria-hidden="true" viewBox="0 0 64 74"><path d="M32 7c-13 0-23 10-23 23 0 16 23 37 23 37s23-21 23-37C55 17 45 7 32 7Z" fill="currentColor"/><circle cx="32" cy="30" r="7" fill="#00b28b"/></svg></span>
          <h3>{show.venue}</h3>
          <p>{show.area}<br /><a className="teal-link" href={show.directions}>Get directions <span aria-hidden="true">›</span></a></p>
        </article>
        <article>
          <span className="round-icon"><svg aria-hidden="true" viewBox="0 0 64 74"><path d="M32 22a6 6 0 1 1 6-6c0 4-6 5-6 10v4" fill="none" stroke="currentColor" strokeWidth="4.4" strokeLinecap="round"/><path d="M32 30 7 50a3 3 0 0 0 2 5h46a3 3 0 0 0 2-5Z" fill="currentColor"/></svg></span>
          <h3>Dress code</h3>
          <p>Flashy, fancy, fun.</p>
        </article>
      </div>
      <div className="rsvp-by">
        <p>RSVP by {show.rsvpBy}</p>
        <a className="solid" href="#/rsvp">RSVP</a>
      </div>
    </section>

    <section className="show-section evening-section" aria-labelledby="evening-heading">
      <div className="shell">
        <h2 id="evening-heading">The evening</h2>
        <EveningTimeline />
      </div>
    </section>

    <section className="present-section" aria-labelledby="present-heading">
      <div className="reading">
        <h2 id="present-heading">Want to present awards of your own?</h2>
        <p>Sign up when you RSVP. Pick a punny name, choose what to spotlight from the past year, and give one award or ten.</p>
        <a className="teal-link" href="#/info">How presenting works <span aria-hidden="true">›</span></a>
      </div>
    </section>

    <dialog ref={dialog} className="modal" aria-labelledby="one-night-photo-dialog">
      <form method="dialog"><button aria-label="Close photo preview" className="modal-close">×</button></form>
      <h2 id="one-night-photo-dialog">Preview your photo</h2>
      <p>Check the hero crop in this tab. Nothing is uploaded or saved.</p>
      <label>Homepage hero <small>Wide crop. Keep the person on the right.</small>
        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file?.type.startsWith('image/')) setPhoto(URL.createObjectURL(file));
          event.currentTarget.value = '';
        }} />
      </label>
      <div className="modal-actions"><button type="button" className="outline" onClick={() => setPhoto(null)}>Restore the current photo</button></div>
    </dialog>
  </OneNightLayout>;
}
