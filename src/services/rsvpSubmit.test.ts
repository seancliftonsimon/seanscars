// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fs = vi.hoisted(() => ({
  calls: [] as { path: string; data: Record<string, unknown> }[],
  next: [] as (() => Promise<void>)[],
  ids: 0,
}));

vi.mock('./firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, path: string) => ({ path }),
  doc: (base: { path?: string }, ...segments: string[]) => {
    const path = segments.length ? segments.join('/') : `${base.path}/auto${++fs.ids}`;
    return { path, id: path.split('/').pop() };
  },
  serverTimestamp: () => 'SERVER_TIME',
  setDoc: (ref: { path: string }, data: Record<string, unknown>) => {
    fs.calls.push({ path: ref.path, data });
    const behave = fs.next.shift();
    return behave ? behave() : Promise.resolve();
  },
}));

import { resetRsvpSubmitState, rsvpFields, submitRsvp, type RsvpForm } from './rsvpSubmit';

const form = (over: Partial<RsvpForm> = {}): RsvpForm => ({
  firstName: 'Test',
  lastName: 'Guest',
  email: 'test@example.com',
  rsvp: 'enthusiastically',
  guestsComment: '',
  attendanceType: '',
  awardName: '',
  brunch: 'Maybe',
  afterParty: 'Yes',
  ...over,
});

const offline = () => Promise.reject(Object.assign(new Error('offline'), { code: 'unavailable' }));
const denied = () => Promise.reject(Object.assign(new Error('nope'), { code: 'permission-denied' }));

beforeEach(() => {
  resetRsvpSubmitState();
  fs.calls = [];
  fs.next = [];
});

describe('rsvpFields', () => {
  it('keeps presenter details only for a guest who accepts and presents', () => {
    expect(rsvpFields(form({ attendanceType: 'present', awardName: ' The Snackies ' }))).toMatchObject({ attendanceType: 'present', awardName: 'The Snackies' });
    expect(rsvpFields(form({ rsvp: 'tentatively', attendanceType: 'present', awardName: 'X' }))).toMatchObject({ attendanceType: 'present', awardName: 'X' });
    expect(rsvpFields(form({ rsvp: 'regretfully', attendanceType: 'present', awardName: 'X' }))).toMatchObject({ attendanceType: 'guest', awardName: '' });
    expect(rsvpFields(form({ attendanceType: '' }))).toMatchObject({ attendanceType: 'guest', awardName: '' });
  });

  it('keeps brunch and after-party answers for guests who are coming, and clears them for a decline', () => {
    expect(rsvpFields(form({ rsvp: 'tentatively' }))).toMatchObject({ brunch: 'Maybe', afterParty: 'Yes' });
    expect(rsvpFields(form({ rsvp: 'regretfully' }))).toMatchObject({ brunch: '', afterParty: '' });
  });
});

describe('submitRsvp', () => {
  it('writes one rsvps document with the existing record shape', async () => {
    const result = await submitRsvp(form({ firstName: ' Test ', guestsComment: 'Pat' }));
    expect(result.status).toBe('saved');
    expect(fs.calls).toHaveLength(1);
    expect(fs.calls[0].path).toMatch(/^rsvps\/auto\d+$/);
    expect(fs.calls[0].data).toEqual({
      firstName: 'Test',
      lastName: 'Guest',
      email: 'test@example.com',
      rsvp: 'enthusiastically',
      guestsComment: 'Pat',
      attendanceType: 'guest',
      awardName: '',
      brunch: 'Maybe',
      afterParty: 'Yes',
      createdAt: 'SERVER_TIME',
      source: 'site',
      seasonHint: '2027',
    });
  });

  it('a failed write can be retried under the same id', async () => {
    fs.next.push(offline);
    const first = await submitRsvp(form());
    expect(first).toMatchObject({ status: 'failed', message: expect.stringMatching(/couldn’t reach the server/) });
    const second = await submitRsvp(form());
    expect(second.status).toBe('saved');
    expect(fs.calls.map((c) => c.path)).toEqual([fs.calls[0].path, fs.calls[0].path]);
  });

  it('a rejected write says to check the answers', async () => {
    fs.next.push(denied);
    expect(await submitRsvp(form())).toMatchObject({ status: 'failed', message: expect.stringMatching(/check your answers/) });
  });

  it('reports pending when unconfirmed, and a retry waits on the same write', async () => {
    let release!: () => void;
    fs.next.push(() => new Promise<void>((r) => (release = r)));
    const first = await submitRsvp(form(), 10);
    expect(first.status).toBe('pending');
    const again = await submitRsvp(form(), 10);
    expect(again.status).toBe('pending');
    expect(fs.calls).toHaveLength(1); // no second write while the first may still land
    release();
    if (first.status !== 'pending') throw new Error('expected pending');
    expect(await first.settled).toMatchObject({ status: 'saved', id: first.id });
    expect(await submitRsvp(form())).toMatchObject({ status: 'saved', id: first.id });
    expect(fs.calls).toHaveLength(1);
  });

  it('same answers after a reload reuse the id; changed answers get a new one', async () => {
    const a = await submitRsvp(form());
    // Simulate a reload: the in-page memory is gone but the tab's sessionStorage is not.
    const saved = window.sessionStorage.getItem('sharemony-rsvp-attempt');
    resetRsvpSubmitState();
    window.sessionStorage.setItem('sharemony-rsvp-attempt', saved!);
    const b = await submitRsvp(form());
    expect(b.id).toBe(a.id);
    const c = await submitRsvp(form({ rsvp: 'tentatively' }));
    expect(c.id).not.toBe(a.id);
  });
});
