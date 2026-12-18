import archiveStyles from './OneNightArchive.css?inline';
import OneNightLayout from './OneNightLayout';

/** Songs by year, newest first. `note` is the parody credit. */
const SONGS: { year: number; songs: { title: string; note?: string; videoId: string }[] }[] = [
  { year: 2025, songs: [
    { title: '2025 Seanscars Opening Medley', videoId: 'AE3kXZzpiMc' },
    { title: 'G-O-T-T-O-G-O', note: 'Chappell Roan parody', videoId: 'E45f_kY8YFo' },
  ] },
  { year: 2024, songs: [
    { title: "You've Never Had Seanscars Like This", note: '2024 Sharemony opening song', videoId: '4WGwyvgxIvE' },
    { title: 'Wow is My Butt Sore', note: 'Billie Eilish parody', videoId: '6KrKB04ct7I' },
  ] },
  { year: 2023, songs: [
    { title: 'Three Star Movies', note: 'Whitney Houston parody', videoId: 'VQOlk5-mpXY' },
    { title: 'Nepo Baby', note: 'Eartha Kitt parody', videoId: 'NSthgSNIN5Q' },
  ] },
];

/** /media in the One Night look. */
export default function OneNightSongs() {
  return <OneNightLayout page="songs" styles={[archiveStyles]}>
    <div className="photo-hero photo-hero--short photo-hero--cutout">
      <div className="shell hero-content">
        <div className="hero-message">
          <h1>Past songs.</h1>
          <p>Original numbers from past Sharemonies</p>
        </div>
      </div>
    </div>

    <main id="main" tabIndex={-1} className="archive-main">
      {SONGS.map(({ year, songs }) => (
        <section key={year} className="archive-year shell" aria-labelledby={`songs-${year}`}>
          <h2 id={`songs-${year}`}>{year}</h2>
          <ul className="songs">
            {songs.map((s) => (
              <li key={s.videoId}>
                <div className="video">
                  <iframe
                    src={`https://www.youtube.com/embed/${s.videoId}`}
                    title={s.note ? `${s.title} (${s.note})` : s.title}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <h3>{s.title}</h3>
                {s.note && <p>{s.note}</p>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  </OneNightLayout>;
}
