import archiveStyles from './OneNightArchive.css?inline';
import OneNightLayout from './OneNightLayout';

const photo = (file: string) => `${import.meta.env.BASE_URL}images/hall-of-fame/${file}.jpg`;

/** Inductees by year, oldest first. */
const INDUCTEES: { year: number; people: { name: string; image: string }[] }[] = [
  { year: 2021, people: [{ name: 'Octavia Spencer', image: photo('octavia-spencer') }] },
  { year: 2022, people: [{ name: 'Joan Cusack', image: photo('joan-cusack') }, { name: 'Jamie Lee Curtis', image: photo('jamie-lee-curtis') }] },
  { year: 2023, people: [{ name: 'Nathan Lane', image: photo('nathan-lane') }, { name: 'Christine Baranski', image: photo('christine-baranski') }] },
  { year: 2024, people: [{ name: 'Agent Dana Scully', image: photo('agent-dana-scully') }, { name: 'Dr. Cristina Yang', image: photo('dr-cristina-yang') }] },
  { year: 2025, people: [{ name: 'Jodie Foster', image: photo('jodie-foster') }, { name: 'Kathy Bates', image: photo('kathy-bates') }] },
];

/** /hall-of-fame in the One Night look. */
export default function OneNightHallOfFame() {
  return <OneNightLayout page="hall" styles={[archiveStyles]}>
    <div className="photo-hero photo-hero--short photo-hero--cutout">
      <div className="shell hero-content">
        <div className="hero-message">
          <h1>Hall of Fame.</h1>
          <p>Honoring LifetiMAchievement in Cinema</p>
        </div>
      </div>
    </div>

    <main id="main" tabIndex={-1} className="archive-main">
      {INDUCTEES.map(({ year, people }) => (
        <section key={year} className="archive-year shell" aria-labelledby={`hof-${year}`}>
          <h2 id={`hof-${year}`}>{year}</h2>
          <ul className="inductees">
            {people.map((p) => (
              <li key={p.name}>
                <img src={p.image} alt={p.name} loading="lazy" decoding="async" />
                <h3>{p.name}</h3>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  </OneNightLayout>;
}
