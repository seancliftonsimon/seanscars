import { currentSharemony } from '../../data/currentSharemony';

const key = 'seanscars:rsvp:' + currentSharemony.isoDay;
let saved = false;

export function rememberRsvp() {
  saved = true;
  try {
    localStorage.setItem(key, '1');
  } catch {
    // Keep the in-memory flag when the browser blocks storage.
  }
}

export function needsReminder() {
  try {
    return !saved && localStorage.getItem(key) !== '1';
  } catch {
    return !saved;
  }
}
