import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { currentSharemony as show } from '../data/currentSharemony';

/** A guest's 2026 picks, as sent for programming the show. Film ids are those in data/films2026.json. */
export interface GuestPicks {
  name: string;
  email: string;
  seen: string[];
  want: string[];
}

export const SEND_TIMEOUT_MS = 12_000;

/** One id per browser, so sending again updates the same record. */
export const newPicksId = () => doc(collection(db, 'watchlists')).id;

/** The full document written to `watchlists/{id}`. firestore.rules lists the same fields. */
export function picksRecord({ name, email, seen, want }: GuestPicks) {
  return { name: name.trim(), email: email.trim(), seen, want, source: 'site', seasonHint: show.season, updatedAt: serverTimestamp() };
}

/** True once Firestore confirms. False on refusal or no answer in time; trying again is always safe. */
export async function sendPicks(id: string, picks: GuestPicks, timeoutMs = SEND_TIMEOUT_MS): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<boolean>((resolve) => { timer = setTimeout(() => resolve(false), timeoutMs); });
  try {
    return await Promise.race([setDoc(doc(db, 'watchlists', id), picksRecord(picks)).then(() => true), timeout]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
