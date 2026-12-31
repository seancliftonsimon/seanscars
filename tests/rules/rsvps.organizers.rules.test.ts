/*
 * firestore.rules against the Firestore emulator (`npm run test:rules`).
 * The RSVP form's own write code runs as an unauthenticated guest; the planner
 * side runs as a signed-in organizer, a signed-in stranger and nobody.
 * Project id `demo-seanscars` never reaches a real Firebase project.
 */
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  setLogLevel,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';
import { seasonInbox } from '../../src/planner/logic/rsvp';

const guest = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('../../src/services/firebase', () => ({ db: guest.db, auth: {} }));

type SubmitModule = typeof import('../../src/services/rsvpSubmit');
let submit: SubmitModule;
let env: RulesTestEnvironment;

const ORGANIZER = 'organizer-uid';
const STRANGER = 'stranger-uid';

const asGuest = () => env.unauthenticatedContext().firestore() as unknown as Firestore;
const asOrganizer = () => env.authenticatedContext(ORGANIZER, { email: 'organizer@example.com' }).firestore() as unknown as Firestore;
const asStranger = () => env.authenticatedContext(STRANGER, { email: 'stranger@example.com' }).firestore() as unknown as Firestore;

const form = (over: Partial<import('../../src/services/rsvpSubmit').RsvpForm> = {}) => ({
  firstName: 'Test',
  lastName: 'Guest',
  email: 'test@example.com',
  rsvp: 'enthusiastically',
  guestsComment: '',
  attendanceType: '',
  awardName: '',
  brunch: 'Yes',
  afterParty: 'Maybe',
  ...over,
});

async function allReplies() {
  let rows: { id: string; [k: string]: unknown }[] = [];
  await env.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDocs(collection(ctx.firestore() as unknown as Firestore, 'rsvps'));
    rows = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  });
  return rows;
}

beforeAll(async () => {
  setLogLevel('error');
  env = await initializeTestEnvironment({
    projectId: 'demo-seanscars',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
  guest.db = asGuest();
  submit = await import('../../src/services/rsvpSubmit');
});

beforeEach(async () => {
  submit.resetRsvpSubmitState();
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore() as unknown as Firestore;
    await setDoc(doc(db, 'organizers', ORGANIZER), { note: 'test organizer' });
    // An older reply for another season, and one already filed.
    await setDoc(doc(db, 'rsvps', 'old-2026'), { ...submit.rsvpRecord(submit.rsvpFields(form({ email: 'old@example.com' }))), createdAt: new Date(), seasonHint: '2026' });
    await setDoc(doc(db, 'rsvps', 'filed'), { ...submit.rsvpRecord(submit.rsvpFields(form({ email: 'filed@example.com' }))), createdAt: new Date(), processed: true, matchedPersonId: 'p1' });
  });
});

afterAll(async () => {
  await env?.cleanup();
});

describe('guests submitting the RSVP form (signed out)', () => {
  for (const [answer, email] of [
    ['enthusiastically', 'accept@example.com'],
    ['tentatively', 'maybe@example.com'],
    ['regretfully', 'decline@example.com'],
  ] as const) {
    it(`${answer}: saved once, only after Firestore confirms`, async () => {
      const result = await submit.submitRsvp(form({ rsvp: answer, email, attendanceType: 'present', awardName: 'The Snackies' }));
      expect(result.status).toBe('saved');
      const rows = (await allReplies()).filter((r) => r.email === email);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        rsvp: answer,
        source: 'site',
        seasonHint: '2027',
        brunch: answer === 'regretfully' ? '' : 'Yes',
        afterParty: answer === 'regretfully' ? '' : 'Maybe',
        attendanceType: answer === 'regretfully' ? 'guest' : 'present',
        awardName: answer === 'regretfully' ? '' : 'The Snackies',
      });
    });
  }

  it('failed, then retried: a rejected reply saves nothing; the corrected retry saves one', async () => {
    const tooLong = 'x'.repeat(2500);
    const failed = await submit.submitRsvp(form({ email: 'retry@example.com', guestsComment: tooLong }));
    expect(failed).toMatchObject({ status: 'failed', message: expect.stringMatching(/check your answers/) });
    expect((await allReplies()).filter((r) => r.email === 'retry@example.com')).toHaveLength(0);

    const retried = await submit.submitRsvp(form({ email: 'retry@example.com', guestsComment: 'Pat' }));
    expect(retried.status).toBe('saved');
    expect((await allReplies()).filter((r) => r.email === 'retry@example.com')).toHaveLength(1);
  });

  it('re-sending the same reply (lost confirmation, reload) leaves one document', async () => {
    const first = await submit.submitRsvp(form({ email: 'again@example.com' }));
    expect(first.status).toBe('saved');
    // A new page load with the same tab: same id, a fresh write that reaches the server as an update.
    const record = submit.rsvpRecord(submit.rsvpFields(form({ email: 'again@example.com' })));
    await assertSucceeds(setDoc(doc(asGuest(), 'rsvps', first.id), record));
    expect((await allReplies()).filter((r) => r.email === 'again@example.com')).toHaveLength(1);
  });

  it('a guest can’t change someone’s reply, resend a filed one, or add fields', async () => {
    const first = await submit.submitRsvp(form({ email: 'mine@example.com' }));
    const changed = submit.rsvpRecord(submit.rsvpFields(form({ email: 'mine@example.com', rsvp: 'regretfully' })));
    await assertFails(setDoc(doc(asGuest(), 'rsvps', first.id), changed));
    const filedAgain = submit.rsvpRecord(submit.rsvpFields(form({ email: 'filed@example.com' })));
    await assertFails(setDoc(doc(asGuest(), 'rsvps', 'filed'), filedAgain));
    await assertFails(updateDoc(doc(asGuest(), 'rsvps', first.id), { processed: true }));
    await assertFails(setDoc(doc(asGuest(), 'rsvps', 'extra'), { ...changed, isAdmin: true }));
    await assertFails(setDoc(doc(asGuest(), 'rsvps', 'backdated'), { ...changed, createdAt: new Date(0) }));
    await assertFails(deleteDoc(doc(asGuest(), 'rsvps', first.id)));
  });
});

describe('reading and filing replies', () => {
  it('signed out: can’t list or read replies', async () => {
    await assertFails(getDocs(collection(asGuest(), 'rsvps')));
    await assertFails(getDoc(doc(asGuest(), 'rsvps', 'old-2026')));
  });

  it('signed in but not an organizer (the passcode alone): can’t list, read or file replies', async () => {
    await assertFails(getDocs(collection(asStranger(), 'rsvps')));
    await assertFails(getDoc(doc(asStranger(), 'rsvps', 'old-2026')));
    await assertFails(updateDoc(doc(asStranger(), 'rsvps', 'old-2026'), { processed: true }));
    // They may check their own (missing) organizer entry, which is how the planner tells them.
    const own = await assertSucceeds(getDoc(doc(asStranger(), 'organizers', STRANGER)));
    expect(own.exists()).toBe(false);
  });

  it('organizer: a test RSVP appears exactly once in the 2027 inbox, and can be filed', async () => {
    const sent = await submit.submitRsvp(form({ email: 'inbox@example.com' }));
    expect(sent.status).toBe('saved');
    const snap = await assertSucceeds(getDocs(collection(asOrganizer(), 'rsvps')));
    const rows = snap.docs.map((d) => ({ ...(d.data() as { email: string; processed?: boolean; seasonHint?: string }), id: d.id, createdAt: d.get('createdAt') }));
    const inbox = seasonInbox(rows, '2027');
    expect(inbox.map((r) => r.email)).toEqual(['inbox@example.com']); // not the 2026 one, not the filed one
    await assertSucceeds(updateDoc(doc(asOrganizer(), 'rsvps', sent.id), { processed: true, matchedPersonId: 'p9' }));
    await assertSucceeds(deleteDoc(doc(asOrganizer(), 'rsvps', 'old-2026')));
  });

  it('organizers can only check their own entry, and nobody edits the list from the app', async () => {
    await assertSucceeds(getDoc(doc(asOrganizer(), 'organizers', ORGANIZER)));
    await assertFails(getDoc(doc(asStranger(), 'organizers', ORGANIZER)));
    await assertFails(getDocs(collection(asOrganizer(), 'organizers')));
    await assertFails(setDoc(doc(asStranger(), 'organizers', STRANGER), { note: 'let me in' }));
    await assertFails(setDoc(doc(asOrganizer(), 'organizers', 'friend'), { note: 'x' }));
  });
});

describe('unrelated rules stay as they were', () => {
  it('guest list, seasons (incl. Film Pool), ballots, timer docs: still open as before', async () => {
    const g = asGuest();
    await assertSucceeds(setDoc(doc(g, 'people', 'p1'), { name: 'Example' }));
    await assertSucceeds(getDoc(doc(g, 'people', 'p1')));
    await assertSucceeds(setDoc(doc(g, 'seasons', '2027', 'films', 'f1'), { title: 'Example' }));
    await assertSucceeds(getDocs(collection(g, 'seasons', '2027', 'films')));
    await assertSucceeds(setDoc(doc(g, 'ballots', 'b1'), { vote: 1, at: serverTimestamp() }));
    await assertSucceeds(setDoc(doc(g, 'showConfigs', 'seanscars-2027-rundown-test'), { segments: [] }));
    await assertFails(setDoc(doc(g, 'somethingElse', 'x'), { a: 1 }));
  });
});
