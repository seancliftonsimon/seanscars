import { useCallback, useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import baseStyles from './OneNightHome.css?inline';

type Page = 'home' | 'about' | 'hall' | 'songs' | 'watchlist' | 'rsvp';

const NAV: { page: Page; href: string; label: string }[] = [
  { page: 'home', href: '#/', label: 'Home' },
  { page: 'about', href: '#/info', label: 'About' },
  { page: 'watchlist', href: '#/watchlist', label: 'Watchlist' },
  { page: 'hall', href: '#/hall-of-fame', label: 'Hall of Fame' },
  { page: 'songs', href: '#/media', label: 'Past songs' },
];

/**
 * The One Night shell shared by every public 2027 page: a shadow root holding
 * OneNightHome.css (plus any page styles), the top bar and the footer. The top
 * bar overlays whatever teal hero the page starts with.
 */
export default function OneNightLayout({ page, styles = [], children }: {
  page: Page;
  styles?: string[];
  children: ReactNode;
}) {
  const [root, setRoot] = useState<ShadowRoot | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const hostRef = useCallback((host: HTMLDivElement | null) => {
    if (host) setRoot(host.shadowRoot ?? host.attachShadow({ mode: 'open' }));
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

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
      <style>{baseStyles}</style>
      {styles.map((css, i) => <style key={i}>{css}</style>)}
      <div onClick={followAnchor} onKeyDown={(event) => { if (event.key === 'Escape') setMenuOpen(false); }}>
        <a className="skip" href="#main">Skip to content</a>
        <header className="topbar">
          <div className="shell topbar-content">
            <a className="brand" href="#/" aria-label="Seanscars home">seansc<span className="brand-orb" aria-hidden="true"></span>rs</a>
            <button className="nav-toggle" type="button" aria-expanded={menuOpen} aria-controls="main-nav" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setMenuOpen(!menuOpen)}><span></span><span></span><span></span></button>
            <nav id="main-nav" className={menuOpen ? 'primary open' : 'primary'} aria-label="Main">
              {NAV.map((n) => <a key={n.page} href={n.href} aria-current={n.page === page ? 'page' : undefined}>{n.label}</a>)}
            </nav>
            <a className="nav-cta" href="#/rsvp" aria-current={page === 'rsvp' ? 'page' : undefined}>RSVP</a>
          </div>
        </header>
        {children}
        <footer className="footer">
          <div className="shell footer-inner">
            <div className="footer-badge">seansc<span className="brand-orb" aria-hidden="true"></span>rs</div>
            <div className="footer-links">
              {NAV.map((n) => <a key={n.page} href={n.href}>{n.label}</a>)}
            </div>
            <p>© 2027 The Seanscars · Not affiliated with Theranos.</p>
          </div>
        </footer>
      </div>
    </>, root)}
  </div>;
}
