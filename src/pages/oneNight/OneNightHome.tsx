import { needsReminder } from './rsvpReminder';
import heroImage from './hero-host.webp';
import OneNightLayout from './OneNightLayout';
import EveningTimeline from './EveningTimeline';
import { currentSharemony as show } from '../../data/currentSharemony';

/** The 2027 homepage: hero, why come, the invitation's facts, the evening, presenting. */
export default function OneNightHome() {
  return <OneNightLayout page="home">
    <div className="photo-hero photo-hero--home photo-hero--cutout">
      <img className="slot-image" src={heroImage} alt="A man in a black turtleneck eyeing a tiny gold award statuette pinched between two fingers." decoding="async" fetchPriority="high" width="850" height="498" />
      <main id="main" tabIndex={-1} className="shell hero-content">
        <div className="hero-message">
          <h1>Revolutionizing movies.</h1>
          <p>One little award at a time.</p>
          <a className="solid" data-remind={needsReminder() || undefined} href="#/rsvp">RSVP</a>
          <p className="hero-facts">
            <span><time dateTime={show.isoDay}>Feb. 20</time> · {show.venue}</span>
            <span>{show.schedule}</span>
          </p>
        </div>
      </main>
    </div>

    <section className="start shell invite-section" aria-labelledby="invite-heading">
      <h2 id="invite-heading">You can't see everything…</h2>
      <p className="intro">so the Seanscars and the other awards presented at the 7th Annual Award Sharemony will help you pick which of last year’s winners to catch up on.</p>
      <p><a className="teal-link invite-watchlist" href="#/watchlist">See how many 2026 movies you’ve seen <span aria-hidden="true">›</span></a></p>

      <ul className="steps guest-actions">
        <li><a className="guest-action" href="#/rsvp">
          <span className="round-icon"><svg aria-hidden="true" viewBox="0 0 64 74">
            <path d="M19 17H9a2 2 0 0 0-2 2v42a3 3 0 0 0 3 3h38a3 3 0 0 0 3-3V19a2 2 0 0 0-2-2H39v9H19zM24 13a5 5 0 0 1 10 0h4v9H20v-9z" fill="currentColor"/>
            <path d="m17 43 7 7 15-15" fill="none" stroke="var(--action-icon-bg, var(--teal))" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg></span>
          <span className="action-label">Send your RSVP</span>
          <span className="action-detail">Reply by {show.rsvpBy}</span>
        </a></li>
        <li><a className="guest-action" href={show.directions}>
          <span className="round-icon"><svg aria-hidden="true" viewBox="0 0 64 74">
            <path d="M32 7c-13 0-23 10-23 23 0 16 23 37 23 37s23-21 23-37C55 17 45 7 32 7Z" fill="currentColor"/>
            <circle cx="32" cy="30" r="7" fill="var(--action-icon-bg, var(--teal))"/>
          </svg></span>
          <span className="action-label">Get directions</span>
          <span className="action-detail">{show.venue}, Southwest DC</span>
        </a></li>
        <li><a className="guest-action" href="#evening-heading">
          <span className="round-icon"><svg aria-hidden="true" viewBox="0 0 64 74">
            <rect x="8" y="14" width="48" height="48" rx="4" fill="currentColor"/>
            <path d="M8 27h48M22 38h20m-20 10h15" stroke="var(--action-icon-bg, var(--teal))" strokeWidth="3.4" strokeLinecap="round"/>
            <path d="M20 8v11M44 8v11" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/>
          </svg></span>
          <span className="action-label">See the schedule</span>
          <span className="action-detail">Social hour, awards, and afters</span>
        </a></li>
      </ul>
    </section>

    <section className="show-section evening-section" aria-labelledby="evening-heading">
      <div className="shell">
        <h2 id="evening-heading" tabIndex={-1}>The evening</h2>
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

  </OneNightLayout>;
}
