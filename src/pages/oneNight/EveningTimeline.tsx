import { currentSharemony as show } from '../../data/currentSharemony';

/** The flow of the evening, worded like the printed invitation. */
const STOPS = [
  { time: '6–7 p.m.', title: 'Social hour', text: `Doors open. ${show.concessions}`, firm: true },
  { time: '7–10 p.m.', title: 'Award show', text: 'Starts promptly at 7. The Seanscars, plus awards from guest presenters.', firm: true },
  { time: `${show.afterParty}`, title: 'After party', text: 'Near the theater. Details to come.', firm: false },
  { time: 'Sunday', title: 'Goodbye brunch', text: `${show.brunchDay.replace('Sunday, ', '')}. Details to come.`, firm: false },
];

export default function EveningTimeline() {
  return (
    <ol className="timeline">
      {STOPS.map((s) => (
        <li key={s.title} className={s.firm ? undefined : 'tbd'}>
          <span className="timeline-dot" aria-hidden="true"></span>
          <p className="timeline-time">{s.time}</p>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </li>
      ))}
    </ol>
  );
}
