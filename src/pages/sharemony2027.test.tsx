import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import Home from './Home';
import Info from './Info';
import RSVP from './RSVP';
import { currentSharemony as show } from '../data/currentSharemony';

vi.mock('../services/firebase', () => ({ db: {} }));

describe('next Sharemony guest pages', () => {
  for (const [label, View] of [['Home', Home], ['Info', Info], ['RSVP', RSVP]] as const) {
    it(`${label} shows the same date, time and new venue`, () => {
      const html = renderToStaticMarkup(<MemoryRouter><View /></MemoryRouter>);
      expect(html).toContain(show.day);
      expect(html).toContain(show.time);
      expect(html).toContain(show.venue);
      expect(html).not.toMatch(/Eaton|1201 K St|2026 Award Sharemony|10:30 PM/);
      if (View !== Home) expect(html).toContain(show.address);
    });
  }
  it('lets a solo guest leave their plus-one field blank', () => {
    const html = renderToStaticMarkup(<MemoryRouter><RSVP /></MemoryRouter>);
    expect(html.match(/<input[^>]+name="guestsComment"[^>]*>/)?.[0]).not.toContain('required');
    expect(html).not.toContain('Working title');
  });
});
