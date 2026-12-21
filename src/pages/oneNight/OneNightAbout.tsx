import aboutStyles from './OneNightAbout.css?inline';
import sharemonyStill from './stills/sharemony-2026.webp';
import OneNightLayout from './OneNightLayout';
import EveningTimeline from './EveningTimeline';
import { currentSharemony as show } from '../../data/currentSharemony';

const PAST_AWARDS = ['The SAMMYs', 'The Hangoria Awards Presented by the Hancademy', 'The Carries', 'The Coleden Globes'];

const SEANSCARS_CATEGORIES = [
  'Most Picture',
  'Worst Picture',
  'The “Hoot and Holler” Award for Best Scream at the Screen Moment',
  'The “I’ll Take Your Word For It” Award for Best Performance in a Movie I’ll Probably Never See',
  'The “Glenn Close, But No Cigar” Honorable MenSeans',
];

/** /info: event information and what the Sharemony is, in the One Night look. */
export default function OneNightAbout() {
  return <OneNightLayout page="about" styles={[aboutStyles]}>
    <div className="photo-hero photo-hero--short photo-hero--cutout">
      <div className="shell hero-content">
        <div className="hero-message">
          <h1>About the night.</h1>
          <p>The Seanscars at the 7th Annual Award Sharemony</p>
        </div>
      </div>
    </div>

    <main id="main" tabIndex={-1}>
      <section className="show-section about-evening" aria-labelledby="about-evening-heading">
        <div className="shell">
          <h2 id="about-evening-heading">{show.day}</h2>
          <EveningTimeline />
        </div>
      </section>

      <section className="shell about-facts" aria-label="Venue and what to know">
        <article>
          <h2>Getting there</h2>
          <p>{show.venue}<br />{show.address}</p>
          <p>A short walk from Waterfront Metro on the Green Line.</p>
          <p className="links">
            <a className="teal-link" href={show.directions}>Get directions <span aria-hidden="true">›</span></a>
            <a className="teal-link" href={show.venueGuide}>Parking and accessibility <span aria-hidden="true">›</span></a>
          </p>
        </article>
        <article>
          <h2>Dress code</h2>
          <p>{show.dress}</p>
        </article>
        <article>
          <h2>Food and drink</h2>
          <p>{show.concessions}</p>
        </article>
      </section>

      <section className="about-feature" aria-labelledby="sharemony-heading">
        <div className="shell about-feature-grid">
          <figure>
            <img src={sharemonyStill} alt="A presenter stands beside a projected awards slide in front of the audience." width="1280" height="720" loading="lazy" decoding="async" />
            <figcaption>The 2026 Award Sharemony</figcaption>
          </figure>
          <div className="about-story">
            <h2 id="sharemony-heading">What is a “Sharemony”?</h2>
            <p>The evening includes the Seanscars and awards presented by guests.</p>
            <p>A few from years past:</p>
            <ul>{PAST_AWARDS.map((a) => <li key={a}>{a}</li>)}</ul>
          </div>
        </div>
      </section>

      <section className="about-story about-category-story" aria-labelledby="about-category-heading">
        <div className="reading">
          <h2 id="about-category-heading">What are the Seanscars?</h2>
          <p>The Seanscars are just one show within the Sharemony, but allotted a suspicious fraction of the running time.</p>
          <p>The Seancademy gives out some of the typical awards, like Best Picture and Best Director, but the Seanscars are anything but typical. This is an award show where Vanessa Hudgens has been triple-nominated for all three of her roles in <i>The Princess Switch: Switched Again</i>, and where Mechagodzilla has been nominated for Best Supporting Actor. Plus, there are several categories unique to the Seanscars that are awarded each year, including:</p>
          <ul>{SEANSCARS_CATEGORIES.map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      </section>

      <section className="show-section about-present" aria-labelledby="present-heading">
        <div className="reading">
          <h2 id="present-heading">Want to present awards of your own?</h2>
          <p>Sign up when you RSVP. Think of a punny name for your awards and decide what you’d like to spotlight from the past year. It could be books, video games, celebrity news stories, “Best Bagel I Had All Year,” anything you feel moved to share. You can give just one award or ten in a row.</p>
          <p>If you RSVP, you’ll get more details in January. The general format is a Google Slides deck with your nominees together on one slide, followed by a slide announcing your winner. It can be a slide with bullet points (which Sean can format to match the Seanscars style), or you can go all out with videos, animations and clip art.</p>
          <p>The sky’s the limit, except for the loose five-minute limit to make sure we can include everyone.</p>
          <div className="rsvp-by">
            <p>RSVP by {show.rsvpBy}</p>
            <a className="solid" href="#/rsvp">RSVP</a>
          </div>
        </div>
      </section>
    </main>
  </OneNightLayout>;
}
