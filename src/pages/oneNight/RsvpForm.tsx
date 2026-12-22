import { rememberRsvp } from './rsvpReminder';
import { loadWatchlist } from './watchlist';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { submitRsvp, type RsvpForm as Answers, type SubmitResult } from '../../services/rsvpSubmit';
import { currentSharemony as show } from '../../data/currentSharemony';

const EMPTY: Answers = {
  firstName: '',
  lastName: '',
  email: '',
  rsvp: '',
  guestsComment: '',
  attendanceType: '',
  awardName: '',
  brunch: '',
  afterParty: '',
};

const ANSWERS = [
  { value: 'enthusiastically', label: 'Enthusiastically accept' },
  { value: 'tentatively', label: 'Tentatively accept' },
  { value: 'regretfully', label: 'Regretfully decline' },
] as const;

const MAYBE = ['Yes', 'Maybe', 'No'] as const;

/** The extra events, asked only of guests who are coming. */
const EXTRAS = [
  { name: 'brunch', question: `Would you be interested in a goodbye brunch on ${show.brunchDay}?` },
  { name: 'afterParty', question: `Do you expect to join the after party, from ${show.afterParty} near the theater?` },
] as const;

const PENDING_MESSAGE =
  'Your RSVP hasn’t gone through yet. Please keep this page open: it will finish sending when your connection is back, or you can press Try again.';

/**
 * The 2027 RSVP form. Saves one reply to Firestore `rsvps` (see
 * services/rsvpSubmit.ts) and shows the thank-you only once Firestore confirms.
 * Rendered inside the One Night page's shadow root, so it uses that page's styles.
 */
export default function RsvpForm() {
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const [sentAnswer, setSentAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // Firestore hasn't confirmed a write that may still land: the answers stay
  // locked so Try again can only re-send the same reply.
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const change = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.currentTarget;
    setAnswers((prev) => ({ ...prev, [name]: value }));
  };

  const showResult = (result: SubmitResult, answer: string) => {
    if (!mounted.current) return;
    if (result.status === 'saved') {
      rememberRsvp();
      setPending(false);
      setError(null);
      setSentAnswer(answer);
    } else if (result.status === 'failed') {
      setPending(false);
      setError(result.message);
    } else {
      setPending(true);
      setError(PENDING_MESSAGE);
      result.settled.then((settled) => showResult(settled, answer));
    }
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      showResult(await submitRsvp(answers), answers.rsvp);
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  if (sentAnswer) {
    const declined = sentAnswer === 'regretfully';
    // Guests who are coming but haven't sent us their 2026 picks yet.
    const picks = loadWatchlist();
    const started = picks.page > 0 || picks.seen.length + picks.want.length > 0;
    return (
      <div className="rsvp-card rsvp-done" role="status">
        <h2>{declined ? 'We’ll miss you.' : 'You’re on the list.'}</h2>
        <p>
          {declined
            ? 'Thanks for letting us know.'
            : `See you ${show.day.replace(/^\w+, /, '')}. Doors and social hour at ${show.doors}; the show starts promptly at ${show.start}`}
        </p>
        {!declined && !picks.sent && <div className="rsvp-next">
          <h3>{started ? 'Finish your 2026 watchlist' : 'One more thing: what have you seen?'}</h3>
          <p>Tell us which 2026 movies you’ve seen and which you want to see. Your picks will help shape the show, and you’ll get a card to share.</p>
          <a className="solid" href="#/watchlist">{started ? 'Finish your watchlist' : 'Start your watchlist'}</a>
        </div>}
        <a className="teal-link" href="#/">Back to the homepage <span aria-hidden="true">›</span></a>
      </div>
    );
  }

  const attending = answers.rsvp !== '' && answers.rsvp !== 'regretfully';
  const busyLabel = loading ? 'Sending…' : pending || error ? 'Try again' : 'Send RSVP';

  return (
    <form className="rsvp-card rsvp-form" onSubmit={send}>
      {error && <p className="rsvp-error" role="alert">{error}</p>}
      <fieldset className="rsvp-fields" disabled={pending}>
        <legend className="visually-hidden">Your RSVP</legend>
        <div className="rsvp-timing" id="rsvp-timing">
          <p><strong>Doors and social hour at {show.doors}</strong> The show starts promptly at {show.start} and runs until 10.</p>
        </div>

        <div className="field-row">
          <label className="field">
            <span>First name</span>
            <input name="firstName" autoComplete="given-name" value={answers.firstName} onChange={change} required />
          </label>
          <label className="field">
            <span>Last name</span>
            <input name="lastName" autoComplete="family-name" value={answers.lastName} onChange={change} required />
          </label>
        </div>
        <label className="field">
          <span>Email</span>
          <input type="email" name="email" autoComplete="email" value={answers.email} onChange={change} required />
        </label>

        <fieldset className="choice-group" aria-describedby="rsvp-timing">
          <legend>Will you join us?</legend>
          {ANSWERS.map((a) => (
            <label key={a.value} className="choice">
              <input type="radio" name="rsvp" value={a.value} checked={answers.rsvp === a.value} onChange={change} required />
              <span>{a.label}</span>
            </label>
          ))}
        </fieldset>

        {attending && (
          <>
            <label className="field">
              <span>Plus-one name or a note <small>(optional)</small></span>
              <input name="guestsComment" value={answers.guestsComment} onChange={change} placeholder="If you’re bringing someone, enter their name" />
            </label>
            <label className="choice">
              <input
                type="checkbox"
                checked={answers.attendanceType === 'present'}
                onChange={(event) => {
                  const presenting = event.currentTarget.checked;
                  setAnswers((prev) => ({ ...prev, attendanceType: presenting ? 'present' : 'guest' }));
                }}
              />
              <span>I’d like to present an award.</span>
            </label>
            {answers.attendanceType === 'present' && (
              <label className="field">
                <span>Award title <small>(optional, a working title is fine)</small></span>
                <input name="awardName" value={answers.awardName} onChange={change} />
              </label>
            )}
            <div className="extras">
              <p className="extras-note" id="extras-note">We’re still working out the details of the Sunday brunch and the after party. Knowing whether you expect to come helps with our head count.</p>
              {EXTRAS.map((x) => (
                <fieldset key={x.name} className="choice-group" aria-describedby="extras-note">
                  <legend>{x.question}</legend>
                  <div className="choice-row">
                    {MAYBE.map((v) => (
                      <label key={v} className="choice">
                        <input type="radio" name={x.name} value={v} checked={answers[x.name] === v} onChange={change} required />
                        <span>{v}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          </>
        )}
        {answers.rsvp === 'regretfully' && (
          <label className="field">
            <span>A note for the hosts <small>(optional)</small></span>
            <input name="guestsComment" value={answers.guestsComment} onChange={change} />
          </label>
        )}
      </fieldset>
      <button type="submit" className="solid" disabled={loading}>{busyLabel}</button>
    </form>
  );
}
