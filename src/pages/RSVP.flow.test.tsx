// @vitest-environment jsdom
/*
 * The RSVP form end to end on the fake Firestore used by `npm run dev:fake`
 * (src/planner/dev/fakeFirestore.ts): what the guest sees, and what lands in
 * `rsvps`. Invented data only.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const net = vi.hoisted(() => ({ failNext: 0, hold: null as Promise<void> | null, writes: 0 }));

vi.mock('../services/firebase', () => ({ db: {}, auth: {} }));
vi.mock('firebase/firestore', async () => {
  const fake = await import('../planner/dev/fakeFirestore');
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
import RSVP from './RSVP';
import { resetRsvpSubmitState } from '../services/rsvpSubmit';
import { seasonInbox } from '../planner/logic/rsvp';
import type { Rsvp } from '../planner/types';

type Stored = Rsvp & { id: string };

async function stored(email: string): Promise<Stored[]> {
  const snap = await getDocs(collection({} as never, 'rsvps'));
  return snap.docs
    .map((d) => ({ ...(d.data() as Rsvp), id: d.id }))
    .filter((r) => r.email === email);
}

function fillIn(answer: 'Enthusiastically Accept' | 'Tentatively Accept' | 'Regretfully Decline', email: string) {
  fireEvent.change(screen.getByLabelText('First Name *'), { target: { value: ' Test ' } });
  fireEvent.change(screen.getByLabelText('Last Name *'), { target: { value: 'Guest' } });
  fireEvent.change(screen.getByLabelText('Email *'), { target: { value: email } });
  fireEvent.click(screen.getByLabelText(answer));
}

const submit = () => fireEvent.submit(screen.getByRole('button', { name: /SUBMIT|TRY AGAIN/ }).closest('form')!);

beforeEach(() => {
  resetRsvpSubmitState();
  net.failNext = 0;
  net.hold = null;
  net.writes = 0;
  render(
    <MemoryRouter>
      <RSVP />
    </MemoryRouter>,
  );
});

afterEach(() => cleanup());

describe('RSVP form on the fake Firestore', () => {
  it('accept: one reply with the planner’s record shape and the 2027 season hint', async () => {
    fillIn('Enthusiastically Accept', 'accept@example.com');
    fireEvent.change(screen.getByLabelText(/Plus-one name/), { target: { value: 'Pat Example' } });
    fireEvent.click(screen.getByLabelText('I’d like to present an award.'));
    fireEvent.change(screen.getByLabelText('Working title (optional)'), { target: { value: 'The Snackies' } });
    submit();
    await screen.findByText('Thank You!');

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
      brunch: false,
      source: 'site',
      seasonHint: '2027',
    });
  });

  it('tentative: saved as tentatively, as a guest', async () => {
    fillIn('Tentatively Accept', 'maybe@example.com');
    submit();
    await screen.findByText('Thank You!');
    const rows = await stored('maybe@example.com');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ rsvp: 'tentatively', attendanceType: 'guest', awardName: '' });
  });

  it('decline: saved as regretfully, with presenter fields cleared', async () => {
    fillIn('Enthusiastically Accept', 'no@example.com');
    fireEvent.click(screen.getByLabelText('I’d like to present an award.'));
    fireEvent.change(screen.getByLabelText('Working title (optional)'), { target: { value: 'Changed my mind' } });
    fireEvent.click(screen.getByLabelText('Regretfully Decline'));
    submit();
    await screen.findByText('Thank You!');
    const rows = await stored('no@example.com');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ rsvp: 'regretfully', attendanceType: 'guest', awardName: '' });
  });

  it('shows success only after Firestore confirms', async () => {
    let release!: () => void;
    net.hold = new Promise<void>((r) => (release = r));
    fillIn('Enthusiastically Accept', 'slow@example.com');
    submit();
    await screen.findByText('SUBMITTING...');
    expect(screen.queryByText('Thank You!')).toBeNull();
    expect(await stored('slow@example.com')).toHaveLength(0);
    await act(async () => release());
    await screen.findByText('Thank You!');
    expect(await stored('slow@example.com')).toHaveLength(1);
  });

  it('failed, then retried: keeps the answers, then saves exactly one reply', async () => {
    net.failNext = 1;
    fillIn('Tentatively Accept', 'retry@example.com');
    submit();
    await screen.findByRole('alert');
    expect(screen.getByRole('alert').textContent).toMatch(/couldn’t reach the server/);
    expect(screen.queryByText('Thank You!')).toBeNull();
    // The guest's input is still there.
    expect((screen.getByLabelText('Email *') as HTMLInputElement).value).toBe('retry@example.com');
    expect((screen.getByLabelText('Tentatively Accept') as HTMLInputElement).checked).toBe(true);
    expect(await stored('retry@example.com')).toHaveLength(0);

    submit(); // Try again
    await screen.findByText('Thank You!');
    expect(net.writes).toBe(2);
    const rows = await stored('retry@example.com');
    expect(rows).toHaveLength(1);
  });

  it('the same answers sent twice from one tab are one reply in the 2027 inbox', async () => {
    fillIn('Enthusiastically Accept', 'twice@example.com');
    submit();
    await screen.findByText('Thank You!');
    // The guest reloads and sends the identical answers again.
    cleanup();
    render(
      <MemoryRouter>
        <RSVP />
      </MemoryRouter>,
    );
    fillIn('Enthusiastically Accept', 'twice@example.com');
    submit();
    await screen.findByText('Thank You!');

    const rows = await stored('twice@example.com');
    expect(rows).toHaveLength(1);
    const inbox = seasonInbox(rows, '2027');
    expect(inbox.filter((r) => r.email === 'twice@example.com')).toHaveLength(1);
    expect(seasonInbox(rows, '2026')).toHaveLength(0);
  });

  it('a double press sends one write', async () => {
    let release!: () => void;
    net.hold = new Promise<void>((r) => (release = r));
    fillIn('Enthusiastically Accept', 'double@example.com');
    submit();
    submit();
    await act(async () => release());
    await screen.findByText('Thank You!');
    await waitFor(async () => expect(await stored('double@example.com')).toHaveLength(1));
    expect(net.writes).toBe(1);
  });
});
