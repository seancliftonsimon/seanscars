import { useEffect, useRef } from 'react';
import archiveStyles from './OneNightArchive.css?inline';
import OneNightLayout from './OneNightLayout';

const photo = (file: string) => `${import.meta.env.BASE_URL}images/hall-of-fame/${file}.jpg`;

/** Inductees by year, oldest first. */
const INDUCTEES: { year: number; award?: string; people: { name: string; image: string }[] }[] = [
  { year: 2021, people: [{ name: 'Octavia Spencer', image: photo('octavia-spencer') }] },
  { year: 2022, people: [{ name: 'Joan Cusack', image: photo('joan-cusack') }, { name: 'Jamie Lee Curtis', image: photo('jamie-lee-curtis') }] },
  { year: 2023, people: [{ name: 'Nathan Lane', image: photo('nathan-lane') }, { name: 'Christine Baranski', image: photo('christine-baranski') }] },
  { year: 2024, people: [{ name: 'Agent Dana Scully', image: photo('agent-dana-scully') }, { name: 'Dr. Cristina Yang', image: photo('dr-cristina-yang') }] },
  { year: 2025, people: [{ name: 'Jodie Foster', image: photo('jodie-foster') }, { name: 'Kathy Bates', image: photo('kathy-bates') }] },
  { year: 2026, people: [{ name: 'Sigourney Weaver', image: photo('sigourney-weaver') }, { name: 'Jane Krakowski', image: photo('jane-krakowski') }] },
  { year: 2026, award: 'Eternal Legends Award', people: [{ name: 'Catherine O’Hara', image: photo('catherine-ohara') }, { name: 'Diane Keaton', image: photo('diane-keaton') }] },
];

function Portrait({ image, name }: { image: string; name: string }) {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = frame.current;
    if (!node || !window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.45) return;
      node.classList.add('glint');
      observer.disconnect();
    }, { threshold: 0.45 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={frame} className="gilt"><img src={image} alt={name} loading="lazy" decoding="async" /></div>;
}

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
      {INDUCTEES.map(({ year, people, award }) => (
        <section key={award ?? year} className="archive-year shell" aria-labelledby={`hof-${award ? 'legends' : year}`}>
          <h2 id={`hof-${award ? 'legends' : year}`}>{year}{award && <span className="award-name">{award}</span>}</h2>
          <ul className="inductees">
            {people.map((p) => (
              <li key={p.name}>
                <Portrait {...p} />
                <h3>{p.name}</h3>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <details className="shell portrait-credits">
        <summary>2026 photo credits</summary>
        <p>Portraits resized for display from Wikimedia Commons.</p>
        <ul>
          <li><a href="https://commons.wikimedia.org/wiki/File:Sigourney_Weaver_at_the_2025_Toronto_International_Film_Festival_(cropped).jpg">Sigourney Weaver</a> · Desmond Herzfelder / WikiPortraits · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></li>
          <li><a href="https://commons.wikimedia.org/wiki/File:JaneKrakowski-byPhilipRomano3.jpg">Jane Krakowski</a> · PhilipRomano · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></li>
          <li><a href="https://commons.wikimedia.org/wiki/File:CATHERINE_OHARA.jpg">Catherine O’Hara</a> · Jerry Avenaim · <a href="https://creativecommons.org/licenses/by-sa/2.5/">CC BY-SA 2.5</a></li>
          <li><a href="https://commons.wikimedia.org/wiki/File:Diane_Keaton_press_photo_(1977).jpg">Diane Keaton</a> · Paramount Pictures/ABC · Public domain in the US</li>
        </ul>
      </details>
    </main>
  </OneNightLayout>;
}
