import rsvpStyles from './OneNightRsvp.css?inline';
import OneNightLayout from './OneNightLayout';
import RsvpForm from './RsvpForm';
import { currentSharemony as show } from '../../data/currentSharemony';

/** /rsvp in the One Night look: a short teal header, the invitation's facts and the form. */
export default function OneNightRsvp() {
  return <OneNightLayout page="rsvp" styles={[rsvpStyles]}>
    <div className="photo-hero photo-hero--short photo-hero--cutout">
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
          <h2 id="rsvp-details-heading">You and a guest are cordially invited.</h2>
          <dl>
            <div><dt>When</dt><dd>{show.day}</dd></div>
            <div className="arrival"><dt>Arrive</dt><dd>Social hour from {show.doors}<br />The award show starts promptly at {show.start} and ends at 10.</dd></div>
            <div><dt>Where</dt><dd>{show.venue}<br />{show.address}<br /><a className="teal-link" href={show.directions}>Get directions <span aria-hidden="true">›</span></a></dd></div>
            <div><dt>Wear</dt><dd>{show.dress}</dd></div>
            <div><dt>Reply</dt><dd>By {show.rsvpBy}</dd></div>
          </dl>
        </aside>
        <RsvpForm />
      </div>
    </main>
  </OneNightLayout>;
}
