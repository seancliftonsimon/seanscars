import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { currentSharemony as show } from '../data/currentSharemony';

/** What the guest typed and picked, as the form holds it. */
export interface RsvpForm {
  firstName: string;
  lastName: string;
  email: string;
  rsvp: string;
  guestsComment: string;
  attendanceType: string;
  awardName: string;
  /** Sunday goodbye brunch: 'Yes' | 'Maybe' | 'No', or '' when not asked (a decline). */
  brunch: string;
  /** After party from 10 p.m.: 'Yes' | 'Maybe' | 'No', or '' when not asked. */
  afterParty: string;
}

/** The form fields as stored on an `rsvps` document (same shape the planner reads). */
export type RsvpFields = RsvpForm;

export type SubmitResult =
  | { status: 'saved'; id: string }
  /** Firestore hasn't confirmed yet. `settled` resolves once it does or fails. */
  | { status: 'pending'; id: string; settled: Promise<SubmitResult> }
  | { status: 'failed'; id: string; message: string };

export const CONFIRM_TIMEOUT_MS = 15_000;
const ATTEMPT_KEY = 'sharemony-rsvp-attempt';

/** Trims the answers and clears presenter fields for a decline, as the planner expects. */
export function rsvpFields(form: RsvpForm): RsvpFields {
  const attending = form.rsvp !== 'regretfully';
  const presenting = attending && form.attendanceType === 'present';
  return {
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    email: form.email.trim(),
    rsvp: form.rsvp,
    guestsComment: form.guestsComment.trim(),
    attendanceType: presenting ? 'present' : 'guest',
    awardName: presenting ? form.awardName.trim() : '',
    brunch: attending ? form.brunch : '',
    afterParty: attending ? form.afterParty : '',
  };
}

/** The full document written to `rsvps/{id}`. */
export function rsvpRecord(fields: RsvpFields) {
  return {
    ...fields,
    createdAt: serverTimestamp(),
    source: 'site',
    seasonHint: show.season,
  };
}

/* ---------- one id per reply ---------- */

interface Attempt {
  id: string;
  fingerprint: string;
}

function readAttempt(): Attempt | null {
  try {
    const raw = window.sessionStorage.getItem(ATTEMPT_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<Attempt>) : null;
    return parsed && typeof parsed.id === 'string' && typeof parsed.fingerprint === 'string'
      ? { id: parsed.id, fingerprint: parsed.fingerprint }
      : null;
  } catch {
    return null;
  }
}

function saveAttempt(attempt: Attempt) {
  try {
    window.sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify(attempt));
  } catch {
    // Private mode: the in-page copy below still prevents duplicates on this page.
  }
}

let memoryAttempt: Attempt | null = null;

/**
 * The document id for these answers. The same answers in the same tab always
 * get the same id (also after a reload), so sending them again overwrites one
 * document instead of adding a second. Changed answers get a new id.
 */
export function replyIdFor(fields: RsvpFields): string {
  const fingerprint = JSON.stringify(fields);
  const known = memoryAttempt ?? readAttempt();
  if (known && known.fingerprint === fingerprint) return known.id;
  const attempt = { id: doc(collection(db, 'rsvps')).id, fingerprint };
  memoryAttempt = attempt;
  saveAttempt(attempt);
  return attempt.id;
}

/* ---------- the write ---------- */

/** Writes in progress or confirmed on this page, by document id. */
const writes = new Map<string, Promise<void>>();

function failureMessage(err: unknown): string {
  const code = (err as { code?: string } | null)?.code ?? '';
  if (code === 'permission-denied' || code === 'invalid-argument' || code === 'failed-precondition') {
    return 'We couldn’t save your RSVP. Please check your answers and try again.';
  }
  return 'We couldn’t reach the server. Your answers are still here, so please try again.';
}

function settle(id: string, write: Promise<void>): Promise<SubmitResult> {
  return write.then(
    () => ({ status: 'saved', id }),
    (err: unknown) => ({ status: 'failed', id, message: failureMessage(err) }),
  );
}

/**
 * Saves one reply with a single Firestore write and reports `saved` only after
 * Firestore confirms it. Calling it again with the same answers reuses the same
 * document id, and while a write is still in flight it waits on that write
 * instead of starting another, so retries can't create duplicate replies.
 */
export async function submitRsvp(form: RsvpForm, timeoutMs = CONFIRM_TIMEOUT_MS): Promise<SubmitResult> {
  const fields = rsvpFields(form);
  const id = replyIdFor(fields);

  let write = writes.get(id);
  if (!write) {
    write = setDoc(doc(db, 'rsvps', id), rsvpRecord(fields));
    writes.set(id, write);
    // A failed write may be tried again; a confirmed one is kept, so a second
    // press after success reports saved without writing again.
    write.catch(() => {
      if (writes.get(id) === write) writes.delete(id);
    });
  }

  const settled = settle(id, write);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<'timeout'>((resolve) => {
    timer = setTimeout(() => resolve('timeout'), timeoutMs);
  });
  const first = await Promise.race([settled, timeout]);
  clearTimeout(timer);
  return first === 'timeout' ? { status: 'pending', id, settled } : first;
}

/** Test hook: forget ids and in-flight writes. */
export function resetRsvpSubmitState() {
  writes.clear();
  memoryAttempt = null;
  try {
    window.sessionStorage.removeItem(ATTEMPT_KEY);
  } catch {
    // ignore
  }
}
