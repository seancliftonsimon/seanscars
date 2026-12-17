import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import Home from './Home';
import Info from './Info';
import RSVP from './RSVP';
import { currentSharemony as show } from '../data/currentSharemony';

vi.mock('../services/firebase', () => ({ db: {} }));

const render = (View: () => React.ReactNode) => renderToStaticMarkup(<MemoryRouter><View /></MemoryRouter>);

describe('next Sharemony guest pages', () => {
  for (const [label, View] of [['Home', Home], ['Info', Info], ['RSVP', RSVP]] as const) {
    it(`${label} shows the same date, venue, doors, start and end`, () => {
      const html = render(View);
      expect(html).toContain(show.day);
      expect(html).toContain(show.venue);
      expect(html).toContain('6 p.m.');
      expect(html).toMatch(/7 p\.m\.|7–10 p\.m\./);
      expect(html).toContain('10 p.m.');
      expect(html).not.toContain(`${show.day} · 7–10 p.m.`); // the old time, with no doors
      expect(html).not.toMatch(/Eaton|1201 K St|2026 Award Sharemony|10:30 PM/);
      if (View !== Home) expect(html).toContain(show.address);
    });

    it(`${label} publishes no RSVP deadline`, () => {
      expect(render(View)).not.toMatch(/deadline|RSVP by|respond by|reply by/i);
    });
  }

  it('Home shows doors and the awards on one line', () => {
    expect(render(Home)).toContain('Doors 6 p.m. · Awards 7–10 p.m.');
  });

  it('Info lists doors, the prompt start and the end time', () => {
    const html = render(Info);
    expect(html).toContain('6 p.m. · Doors open');
    expect(html).toContain('Social hour');
    expect(html).toContain('7 p.m. · The awards start promptly');
    expect(html).toContain('The show runs until 10 p.m.');
  });

  it('RSVP shows the arrival times before the answer, with no social-hour checkbox', () => {
    const html = render(RSVP);
    const timing = html.indexOf('Doors open at 6 p.m. for the social hour. The awards start promptly at 7 p.m.');
    expect(timing).toBeGreaterThan(-1);
    expect(timing).toBeLessThan(html.indexOf('name="rsvp"'));
    expect(html).toContain('The show runs until 10 p.m.');
    // The only checkbox (presenting) appears after accepting, so none shows up front.
    expect(html).not.toContain('type="checkbox"');
  });

  it('lets a solo guest leave their plus-one field blank', () => {
    const html = render(RSVP);
    expect(html.match(/<input[^>]+name="guestsComment"[^>]*>/)?.[0]).not.toContain('required');
    expect(html).not.toContain('Working title');
  });
});
