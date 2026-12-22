// @vitest-environment jsdom
/*
 * The 2027 RSVP form end to end on the fake Firestore used by `npm run dev:fake`
 * (src/planner/dev/fakeFirestore.ts): what the guest sees, and what lands in
 * `rsvps`. Invented data only; nothing reaches the real project.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const net = vi.hoisted(() => ({ failNext: 0, hold: null as Promise<void> | null, writes: 0 }));

vi.mock('../../services/firebase', () => ({ db: {}, auth: {} }));
vi.mock('firebase/firestore', async () => {
  const fake = await import('../../planner/dev/fakeFirestore');
  return {
    ...fake,
    // The fake store, with switchable network trouble in front of it.
    setDoc: async (...args: Parameters<typeof fake.setDoc>) => {
      net.writes += 1;
      if (net.hold) await net.hold;
      if (net.failNext > 0) {
        net.failNext -= 1;
        throw Object.assign(new Error('offline'), { code: 'unavailable' });
      }
      return fake.setDoc(...args);
    },
  };
});

import { collection, getDocs } from 'firebase/firestore';
import RsvpForm from './RsvpForm';
import { resetRsvpSubmitState } from '../../services/rsvpSubmit';
import type { Rsvp } from '../../planner/types';

type Stored = Rsvp & { id: string };
type Answer = 'Enthusiastically accept' | 'Tentatively accept' | 'Regretfully decline';

async function stored(email: string): Promise<Stored[]> {
  const snap = await getDocs(collection({} as never, 'rsvps'));
  return snap.docs.map((d) => ({ ...(d.data() as Rsvp), id: d.id })).filter((r) => r.email === email);
}

function fillIn(answer: Answer, email: string) {
  fireEvent.change(screen.getByLabelText('First name'), { target: { value: ' Test ' } });
  fireEvent.change(screen.getByLabelText('Last name'), { target: { value: 'Guest' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } });
  fireEvent.click(screen.getByLabelText(answer));
  if (answer !== 'Regretfully decline') {
    fireEvent.click(within(group(/goodbye brunch/)).getByLabelText('Maybe'));
    fireEvent.click(within(group(/after party/)).getByLabelText('Yes'));
  }
}

const group = (name: RegExp) => screen.getByRole('group', { name });

const submit = () => fireEvent.submit(screen.getByRole('button', { name: /Send RSVP|Try again|Sending/ }).closest('form')!);

beforeEach(() => {
  resetRsvpSubmitState();
  Object.assign(net, { failNext: 0, hold: null, writes: 0 });
  render(<RsvpForm />);
});

afterEach(() => cleanup());

describe('2027 RSVP form on the fake Firestore', () => {
  it('states 6 p.m. doors and social hour and a prompt 7 p.m. start, with no social-hour checkbox', () => {
    const timing = document.getElementById('rsvp-timing')!;
    expect(timing.textContent).toMatch(/Doors and social hour at 6 p\.m\./);
    expect(timing.textContent).toMatch(/starts promptly at 7 p\.m\./);
    expect(timing.textContent).not.toMatch(/covers/);
    fireEvent.click(screen.getByLabelText('Enthusiastically accept'));
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(1);
    expect(screen.getByLabelText('I’d like to present an award.')).toBe(boxes[0]);
  });

  it('asks guests who are coming about the Sunday brunch and the 10 p.m. after party, with Maybe', () => {
    expect(screen.queryByRole('group', { name: /goodbye brunch/ })).toBeNull();
    fireEvent.click(screen.getByLabelText('Tentatively accept'));
    for (const name of [/goodbye brunch on Sunday, February 21/, /after party, from 10 p\.m\. near the theater/]) {
      const g = group(name);
      expect(within(g).getAllByRole('radio').map((r) => (r as HTMLInputElement).value)).toEqual(['Yes', 'Maybe', 'No']);
    }
    expect(screen.getByText(/still working out the details/).textContent).toMatch(/head count/);
    fireEvent.click(screen.getByLabelText('Regretfully decline'));
    expect(screen.queryByRole('group', { name: /after party/ })).toBeNull();
  });

  it('accept: one reply in the planner’s record shape with the 2027 season hint', async () => {
    fillIn('Enthusiastically accept', 'accept@example.com');
    fireEvent.change(screen.getByLabelText(/Plus-one name/), { target: { value: 'Pat Example' } });
    fireEvent.click(screen.getByLabelText('I’d like to present an award.'));
    fireEvent.change(screen.getByLabelText(/Award title/), { target: { value: 'The Snackies' } });
    submit();
    await screen.findByText('You’re on the list.');

    const rows = await stored('accept@example.com');
    expect(rows).toHaveLength(1);
    const { id, createdAt, ...rest } = rows[0];
    expect(id).toBeTruthy();
    expect(createdAt).toBeTruthy();
    expect(rest).toEqual({
      firstName: 'Test',
      lastName: 'Guest',
      email: 'accept@example.com',
      rsvp: 'enthusiastically',
      guestsComment: 'Pat Example',
      attendanceType: 'present',
      awardName: 'The Snackies',
      brunch: 'Maybe',
      afterParty: 'Yes',
      source: 'site',
      seasonHint: '2027',
    });
  });

  it('tentative: saved as tentatively, as a guest', async () => {
    fillIn('Tentatively accept', 'maybe@example.com');
    submit();
    await screen.findByText('You’re on the list.');
    const rows = await stored('maybe@example.com');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ rsvp: 'tentatively', attendanceType: 'guest', awardName: '' });
  });

  it('decline: saved as regretfully, with presenter fields cleared', async () => {
    fillIn('Enthusiastically accept', 'no@example.com');
    fireEvent.click(screen.getByLabelText('I’d like to present an award.'));
    fireEvent.change(screen.getByLabelText(/Award title/), { target: { value: 'Changed my mind' } });
    fireEvent.click(screen.getByLabelText('Regretfully decline'));
    expect(screen.queryByRole('checkbox')).toBeNull();
    submit();
    await screen.findByText('We’ll miss you.');
    const rows = await stored('no@example.com');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ rsvp: 'regretfully', attendanceType: 'guest', awardName: '', brunch: '', afterParty: '' });
  });

  it('shows the thank-you only after Firestore confirms', async () => {
    let release!: () => void;
    net.hold = new Promise<void>((r) => (release = r));
    fillIn('Enthusiastically accept', 'slow@example.com');
    submit();
    await screen.findByText('Sending…');
    expect(screen.queryByText('You’re on the list.')).toBeNull();
    expect(await stored('slow@example.com')).toHaveLength(0);
    await act(async () => release());
    await screen.findByText('You’re on the list.');
    expect(await stored('slow@example.com')).toHaveLength(1);
  });

  it('failed, then retried: keeps the answers, then saves exactly one reply', async () => {
    net.failNext = 1;
    fillIn('Tentatively accept', 'retry@example.com');
    submit();
    expect((await screen.findByRole('alert')).textContent).toMatch(/couldn’t reach the server/);
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('retry@example.com');
    expect((screen.getByLabelText('Tentatively accept') as HTMLInputElement).checked).toBe(true);
    expect(await stored('retry@example.com')).toHaveLength(0);

    submit(); // Try again
    await screen.findByText('You’re on the list.');
    expect(net.writes).toBe(2);
    expect(await stored('retry@example.com')).toHaveLength(1);
  });

  it('the same answers sent again after a reload are still one reply', async () => {
    fillIn('Enthusiastically accept', 'twice@example.com');
    submit();
    await screen.findByText('You’re on the list.');
    cleanup();
    render(<RsvpForm />);
    fillIn('Enthusiastically accept', 'twice@example.com');
    submit();
    await screen.findByText('You’re on the list.');
    const rows = await stored('twice@example.com');
    expect(rows).toHaveLength(1);
    expect(rows[0].seasonHint).toBe('2027');
  });

  it('the thank-you points guests who are coming to the watchlist until they have sent one', async () => {
    const reply = async (answer: Answer, email: string, list: object | null) => {
      cleanup();
      resetRsvpSubmitState();
      localStorage.clear();
      if (list) localStorage.setItem('seanscars:watchlist:2026', JSON.stringify(list));
      render(<RsvpForm />);
      fillIn(answer, email);
      submit();
      await screen.findByText(/You’re on the list|We’ll miss you/);
      return screen.queryByRole('link', { name: /your watchlist/ })?.textContent;
    };
    expect(await reply('Enthusiastically accept', 'n1@example.com', null)).toBe('Start your watchlist');
    expect(await reply('Tentatively accept', 'n2@example.com', { page: 2 })).toBe('Finish your watchlist');
    expect(await reply('Enthusiastically accept', 'n3@example.com', { sendId: 'x', sent: true })).toBeUndefined();
    expect(await reply('Regretfully decline', 'n4@example.com', null)).toBeUndefined();
    localStorage.clear();
  });

  it('a double press sends one write', async () => {
    let release!: () => void;
    net.hold = new Promise<void>((r) => (release = r));
    fillIn('Enthusiastically accept', 'double@example.com');
    submit();
    submit();
    await act(async () => release());
    await screen.findByText('You’re on the list.');
    await waitFor(async () => expect(await stored('double@example.com')).toHaveLength(1));
    expect(net.writes).toBe(1);
  });
});
