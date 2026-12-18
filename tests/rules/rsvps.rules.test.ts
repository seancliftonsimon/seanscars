/*
 * The 2027 RSVP form's own write code against the repo's firestore.rules, on
 * the Firestore emulator (`npm run test:rules`). Project id `demo-seanscars`
 * never reaches a real Firebase project. Guests are signed out.
 */
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDocs, setDoc, setLogLevel, type Firestore } from 'firebase/firestore';

const guest = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('../../src/services/firebase', () => ({ db: guest.db, auth: {} }));

type SubmitModule = typeof import('../../src/services/rsvpSubmit');
let submit: SubmitModule;
let env: RulesTestEnvironment;

const asGuest = () => env.unauthenticatedContext().firestore() as unknown as Firestore;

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

async function replies(email: string) {
  let rows: { id: string; [k: string]: unknown }[] = [];
  await env.withSecurityRulesDisabled(async (ctx) => {
    const snap = await getDocs(collection(ctx.firestore() as unknown as Firestore, 'rsvps'));
    rows = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  });
  return rows.filter((r) => r.email === email);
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
});

afterAll(async () => {
  await env?.cleanup();
});

describe('guests submitting the 2027 RSVP form', () => {
  for (const [answer, email] of [
    ['enthusiastically', 'accept@example.com'],
    ['tentatively', 'maybe@example.com'],
    ['regretfully', 'decline@example.com'],
  ] as const) {
    it(`${answer}: accepted by the rules and saved once`, async () => {
      const result = await submit.submitRsvp(form({ rsvp: answer, email, attendanceType: 'present', awardName: 'The Snackies' }));
      expect(result.status).toBe('saved');
      const rows = await replies(email);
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

  it('a reply the rules reject saves nothing; the corrected retry saves one', async () => {
    const failed = await submit.submitRsvp(form({ email: 'retry@example.com', guestsComment: 'x'.repeat(2500) }));
    expect(failed).toMatchObject({ status: 'failed', message: expect.stringMatching(/check your answers/) });
    expect(await replies('retry@example.com')).toHaveLength(0);
    const retried = await submit.submitRsvp(form({ email: 'retry@example.com', guestsComment: 'Pat' }));
    expect(retried.status).toBe('saved');
    expect(await replies('retry@example.com')).toHaveLength(1);
  });

  it('re-sending the same reply after a reload overwrites one document', async () => {
    const first = await submit.submitRsvp(form({ email: 'again@example.com' }));
    expect(first.status).toBe('saved');
    const record = submit.rsvpRecord(submit.rsvpFields(form({ email: 'again@example.com' })));
    await assertSucceeds(setDoc(doc(asGuest(), 'rsvps', first.id), record));
    expect(await replies('again@example.com')).toHaveLength(1);
  });

  it('extra fields and back-dated timestamps are refused on create', async () => {
    const record = submit.rsvpRecord(submit.rsvpFields(form()));
    await assertFails(setDoc(doc(asGuest(), 'rsvps', 'extra'), { ...record, isAdmin: true }));
    await assertFails(setDoc(doc(asGuest(), 'rsvps', 'backdated'), { ...record, createdAt: new Date(0) }));
  });
});
