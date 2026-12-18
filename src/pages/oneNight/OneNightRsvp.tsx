import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import heroImage from './home.webp';
import homeStyles from './OneNightHome.css?inline';
import rsvpStyles from './OneNightRsvp.css?inline';
import RsvpForm from './RsvpForm';
import { currentSharemony as show } from '../../data/currentSharemony';

/**
 * /rsvp in the One Night look: the homepage's styles (OneNightHome.css) in a
 * shadow root, plus OneNightRsvp.css for the form.
 */
export default function OneNightRsvp() {
  const [root, setRoot] = useState<ShadowRoot | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const hostRef = useCallback((host: HTMLDivElement | null) => {
    if (host) setRoot(host.shadowRoot ?? host.attachShadow({ mode: 'open' }));
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Same-page anchors (#main) live in the shadow root; route links (#/…) go to the router.
  function followAnchor(event: MouseEvent<HTMLDivElement>) {
    const link = (event.target as Element).closest('a');
    if (!link) return;
    setMenuOpen(false);
    const href = link.getAttribute('href');
    if (!href?.startsWith('#') || href.startsWith('#/')) return;
    const target = root?.getElementById(href.slice(1));
    if (!target) return;
    event.preventDefault();
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return <div ref={hostRef} data-theme="one-night">
    {root && createPortal(<>
      <style>{homeStyles}</style>
      <style>{rsvpStyles}</style>
      <div onClick={followAnchor} onKeyDown={(event) => { if (event.key === 'Escape') setMenuOpen(false); }}>
        <a className="skip" href="#main">Skip to the form</a>
        <div className="photo-hero photo-hero--rsvp">
          <img className="slot-image" src={heroImage} alt="" decoding="async" width="1600" height="900" />
          <header className="topbar">
            <div className="shell topbar-content">
              <a className="brand" href="#/" aria-label="Seanscars home">seansc<span className="brand-orb" aria-hidden="true"></span>rs</a>
              <button className="nav-toggle" type="button" aria-expanded={menuOpen} aria-controls="main-nav" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setMenuOpen(!menuOpen)}><span></span><span></span><span></span></button>
              <nav id="main-nav" className={menuOpen ? 'primary open' : 'primary'} aria-label="Main">
                <a href="#/">Home</a>
                <a href="#/info">About</a>
                <a href="#/history">Past shows</a>
              </nav>
              <a className="nav-cta" href="#main">RSVP</a>
            </div>
          </header>
          <div className="shell hero-content">
            <div className="hero-message">
              <h1>Take your seat.</h1>
              <p>February 20, 2027 · {show.venue}</p>
            </div>
          </div>
        </div>

        <main id="main" tabIndex={-1} className="rsvp-section">
          <div className="shell rsvp-layout">
            <aside className="rsvp-details" aria-labelledby="rsvp-details-heading">
              <p className="overline">Your Invitation</p>
              <h2 id="rsvp-details-heading">You and a guest are invited.</h2>
              <dl>
                <div><dt>When</dt><dd>{show.day}</dd></div>
                <div className="arrival"><dt>Arrive</dt><dd>Doors and social hour at {show.doors}<br />The show starts promptly at {show.start} and ends at 10.</dd></div>
                <div><dt>Where</dt><dd>{show.venue}<br />{show.address}<br /><a className="teal-link" href={show.directions}>Get directions <span aria-hidden="true">›</span></a></dd></div>
                <div><dt>Wear</dt><dd>{show.dress}</dd></div>
              </dl>
            </aside>
            <RsvpForm />
          </div>
        </main>

        <footer className="footer">
          <div className="shell footer-inner">
            <div className="footer-badge">seansc<span className="brand-orb" aria-hidden="true"></span>rs</div>
            <div className="footer-links">
              <a href="#/">Home</a>
              <a href="#/info">About</a>
              <a href="#/history">Past shows</a>
            </div>
            <p>© 2027 The Seanscars · A film-awards invitation and visual parody. Not affiliated with Theranos.</p>
          </div>
        </footer>
      </div>
    </>, root)}
  </div>;
}
