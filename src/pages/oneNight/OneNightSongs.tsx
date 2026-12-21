import { useState } from 'react';
import opening2026 from './stills/ViQLy2LVbIU.webp';
import imGood from './stills/NhE_e0uhX4k.webp';
import opening2025 from './stills/AE3kXZzpiMc.webp';
import gotToGo from './stills/E45f_kY8YFo.webp';
import opening2024 from './stills/4WGwyvgxIvE.webp';
import buttSore from './stills/6KrKB04ct7I.webp';
import threeStar from './stills/VQOlk5-mpXY.webp';
import nepoBaby from './stills/NSthgSNIN5Q.webp';
import archiveStyles from './OneNightArchive.css?inline';
import OneNightLayout from './OneNightLayout';

/** Songs by year, newest first. `note` is an optional credit. */
const SONGS: { year: number; songs: { title: string; note?: string; videoId: string; still: string }[] }[] = [
  { year: 2026, songs: [
    { title: '2026 Seanscars Opening Medley', videoId: 'ViQLy2LVbIU', still: opening2026 },
    { title: 'I’m Good (Live)', note: 'Hannah Litman and Cassie Collentine', videoId: 'NhE_e0uhX4k', still: imGood },
  ] },
  { year: 2025, songs: [
    { title: '2025 Seanscars Opening Medley', videoId: 'AE3kXZzpiMc', still: opening2025 },
    { title: 'G-O-T-T-O-G-O', note: 'Chappell Roan parody', videoId: 'E45f_kY8YFo', still: gotToGo },
  ] },
  { year: 2024, songs: [
    { title: "You've Never Had Seanscars Like This", note: '2024 Sharemony opening song', videoId: '4WGwyvgxIvE', still: opening2024 },
    { title: 'Wow is My Butt Sore', note: 'Billie Eilish parody', videoId: '6KrKB04ct7I', still: buttSore },
  ] },
  { year: 2023, songs: [
    { title: 'Three Star Movies', note: 'Whitney Houston parody', videoId: 'VQOlk5-mpXY', still: threeStar },
    { title: 'Nepo Baby', note: 'Eartha Kitt parody', videoId: 'NSthgSNIN5Q', still: nepoBaby },
  ] },
];

/** /media in the One Night look. */
export default function OneNightSongs() {
  const [playing, setPlaying] = useState<string | null>(null);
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
                  {playing === s.videoId ? (
                    <iframe
                      ref={(frame) => frame?.focus({ preventScroll: true })}
                      src={`https://www.youtube-nocookie.com/embed/${s.videoId}?autoplay=1&rel=0`}
                      title={s.title}
                      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  ) : (
                    <button className="video-trigger" type="button" aria-label={`Play ${s.title}`} onClick={() => setPlaying(s.videoId)}>
                      <img src={s.still} alt="" width="768" height="432" loading={year === SONGS[0].year ? 'eager' : 'lazy'} decoding="async" />
                      <span className="video-play" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M8 4v16l13-8z" /></svg>
                      </span>
                    </button>
                  )}
                </div>
                <h3>{s.title}</h3>
                {s.note && <p>{s.note}</p>}
                {playing === s.videoId && (
                  <a className="teal-link video-fallback" href={`https://www.youtube.com/watch?v=${s.videoId}`} target="_blank" rel="noreferrer">Watch on YouTube</a>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  </OneNightLayout>;
}
