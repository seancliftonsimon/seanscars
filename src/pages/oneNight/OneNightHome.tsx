import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import heroImage from './hero-host.webp';
import styles from './OneNightHome.css?inline';

export default function OneNightHome() {
  const [root, setRoot] = useState<ShadowRoot | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const hostRef = useCallback((host: HTMLDivElement | null) => {
    if (host) setRoot(host.shadowRoot ?? host.attachShadow({ mode: 'open' }));
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo);
  }, [photo]);

  function followAnchor(event: MouseEvent<HTMLDivElement>) {
    const link = (event.target as Element).closest('a');
    if (!link) return;
    setMenuOpen(false);
    const href = link.getAttribute('href');
    if (!href?.startsWith('#') || href.startsWith('#/')) return;
    const target = root?.getElementById(href.slice(1));
    if (!target) return;
    event.preventDefault();
    if (target.id === 'main') target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return <div ref={hostRef} data-theme="one-night">
    {root && createPortal(<>
      <style>{styles}</style>
      <div onClick={followAnchor} onKeyDown={(event) => { if (event.key === 'Escape') setMenuOpen(false); }}>
        <a className="skip" href="#main">Skip to content</a>
        <div className={photo ? "photo-hero photo-hero--home" : "photo-hero photo-hero--home photo-hero--cutout"}><img className="slot-image" src={photo ?? heroImage} alt={photo ? "Your photo preview." : "A man in a black turtleneck eyeing a tiny gold award statuette pinched between two fingers."} decoding="async" width="850" height="664" />
        <header className="topbar ">
        <div className="shell topbar-content">
        <a className="brand" href="#/" aria-label="Seanscars home">seansc<span className="brand-orb" aria-hidden="true"></span>rs</a><button className="nav-toggle" type="button" aria-expanded={menuOpen} aria-controls="main-nav" aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen(!menuOpen)}><span></span><span></span><span></span></button>
        <nav id="main-nav" className={menuOpen ? "primary open" : "primary"} aria-label="Main">
        <a href="#start">Get started</a>
        <a href="#show">Show menu</a>
        <a href="#venue">Venue</a>
        <a href="#/info">About</a>
        <a href="#invitation">Invitation</a>
        </nav>
        <a className="nav-cta" href="#invitation">RSVP</a>
        </div>
        </header>
        <main id="main" tabIndex={-1} className="shell hero-content">
        <div className="hero-message">
        <h1>Own the night.</h1>
        <p>We’re making it easier to celebrate the movies you loved. Take your seat, and see the year in film in a whole new way.</p>
        <a className="solid" href="#start">Get Started</a>
        </div>
        </main>
        </div>
        <section id="start" className="start shell">
        <h2>It’s easy to get started.</h2>
        <p className="intro">Celebrating the movies shouldn’t be complicated. So we’ve made it incredibly simple.<br className="wide-only" /> One night. One theater. All the awards we thought someone else should have given out.</p>
        <div className="steps">
        <article>
        <a className="round-icon" href="#invitation" aria-label="Send your RSVP"><svg aria-hidden="true" viewBox="0 0 64 74"><path d="M19 17H9a2 2 0 0 0-2 2v42a3 3 0 0 0 3 3h38a3 3 0 0 0 3-3V19a2 2 0 0 0-2-2H39v9H19z" fill="currentColor"/><path d="M24 13a5 5 0 0 1 10 0h4v9H20v-9z" fill="currentColor"/><circle cx="29" cy="15" r="2.4" fill="#00b28b"/><path d="M17 34h23M17 43h23M17 52h13" fill="none" stroke="#00b28b" strokeWidth="3.4" strokeLinecap="round"/></svg>
        </a>
        <h3>Send your RSVP</h3>
        <p>Let us know if you can make it and whether you’ll bring a guest.</p>
        </article>
        <article>
        <a className="round-icon" href="#venue" aria-label="Visit 4EYE Film Center"><svg aria-hidden="true" viewBox="0 0 64 74"><path d="M32 7c-13 0-23 10-23 23 0 16 23 37 23 37s23-21 23-37C55 17 45 7 32 7Z" fill="currentColor"/><circle cx="32" cy="30" r="7" fill="#00b28b"/></svg>
        </a>
        <h3>Visit 4EYE Film Center</h3>
        <p>Find us in Southwest DC, a short walk from Waterfront Metro.</p>
        </article>
        <article>
        <a className="round-icon" href="#show" aria-label="See the results"><svg aria-hidden="true" viewBox="0 0 64 74"><rect x="8" y="9" width="48" height="58" rx="3" fill="currentColor"/><path d="M21 52V39m10 13v-9m10 9V27" stroke="#00b28b" strokeWidth="4" strokeLinecap="round"/></svg>
        </a>
        <h3>See the results</h3>
        <p>Take your seat for one night of awards, guest presenters, and a few surprises.</p>
        </article>
        </div>
        <a className="teal-link" href="#invitation">Get started <span aria-hidden="true">›</span>
        </a>
        </section>
        <section id="show" className="show-section">
        <div className="reading">
        <p className="overline">The Show Menu</p>
        <h2>You can see everything.</h2>
        <p>The Seanscars are the centerpiece of the seventh annual Award Sharemony. The evening mixes original awards, guest presenters, and the kind of movie opinions that deserve a microphone.</p>
        <a className="teal-link" href="#/info">About the Sharemony <span aria-hidden="true">›</span>
        </a>
        </div>
        </section>
        <section id="venue" className="venue-section shell">
        <div>
        <p className="overline">Our Venue</p>
        <h2>4EYE Film Center.</h2>
        <p>340 Maple Drive SW<br />Washington, DC 20024</p>
        <a className="teal-link" href="https://www.google.com/maps/search/?api=1&query=4EYE+Film+Center%2C+340+Maple+Drive+SW%2C+Washington%2C+DC+20024">Get directions <span aria-hidden="true">›</span>
        </a>
        </div>
        <div>
        <p className="overline">The Night</p>
        <h2>Saturday, February 20.</h2>
        <p>2027 · Doors at 6 p.m. · Show starts promptly at 7 p.m.<br />Flashy, fancy, fun. Wear whatever makes you feel red-carpet ready.</p>
        <a className="teal-link" href="#invitation">View the invitation <span aria-hidden="true">›</span>
        </a>
        </div>
        </section>
        <section id="invitation" className="invitation-section">
        <div className="reading">
        <p className="overline">Your Invitation</p>
        <h2>You and a guest are invited.</h2>
        <p>The Seanscars at the 7th Annual Award Sharemony.<br />February 20, 2027 · 4EYE Film Center<br />Doors and social hour at 6 p.m. · Show 7–10 p.m.</p>
        <a className="solid" href="#/rsvp">RSVP</a>
        </div>
        </section>
        <footer className="footer">
        <div className="shell footer-inner">
        <div className="footer-badge">seansc<span className="brand-orb" aria-hidden="true"></span>rs</div>
        <div className="footer-links">
        <a href="#/info">About</a>
        <a href="#/history">Past shows</a><button type="button" onClick={() => dialog.current?.showModal()}>Preview your photo</button>
        </div>
        <p>© 2027 The Seanscars · A film-awards invitation and visual parody. Not affiliated with Theranos.</p>
        </div>
        </footer>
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
      </div>
    </>, root)}
  </div>;
}
