import { currentSharemony as show } from '../../data/currentSharemony';

/** The flow of the evening, worded like the printed invitation. */
const STOPS = [
  { time: '6–7 p.m.', title: 'Social hour', text: `Doors open. ${show.concessions}`, firm: true },
  { time: '7–10 p.m.', title: 'The Sharemony', text: 'The show starts promptly at 7 p.m. and runs until 10 p.m., with an intermission.', firm: true },
  { time: `${show.afterParty}`, title: 'After party', text: 'Near the theater. Details to come.', firm: false },
  { time: show.brunchDay.replace('Sunday, ', ''), title: 'Goodbye brunch', text: 'Details to come.', firm: false },
];

export default function EveningTimeline() {
  return (
    <ol className="timeline">
      {STOPS.map((s, index) => (
        <li key={s.title} className={s.firm ? undefined : 'tbd'}>
          {index === 0 && <strong className="timeline-day">Saturday</strong>}
          {index === 3 && <strong className="timeline-day">Sunday</strong>}
          <span className="timeline-dot" aria-hidden="true"></span>
          <p className="timeline-time">{s.time}</p>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </li>
      ))}
    </ol>
  );
}
