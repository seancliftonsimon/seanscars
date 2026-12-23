import { collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import { currentSharemony as show } from '../data/currentSharemony';
import { FILMS, rankByGuestPicks, type AnonymousPicks } from '../pages/oneNight/watchlist';

const ORDER_TIMEOUT_MS = 2500;
const fallback = () => FILMS.map((film) => film.id);

type FirestoreValue = { arrayValue?: { values?: { stringValue?: unknown }[] } };
type ProjectedRow = { document?: { fields?: { seen?: FirestoreValue; want?: FirestoreValue } } };

function filmIds(value?: FirestoreValue): unknown[] {
  return Array.isArray(value?.arrayValue?.values)
    ? value.arrayValue.values.map((entry) => entry?.stringValue)
    : [];
}

/** Only film selections are returned by the projection, never guest names or email addresses. */
export async function fetchGuestPicks(projectId: string, season: string, apiKey?: string, signal?: AbortSignal): Promise<AnonymousPicks[]> {
  const endpoint = new URL(`https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents:runQuery`);
  if (apiKey) endpoint.searchParams.set('key', apiKey);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'watchlists' }],
        select: { fields: [{ fieldPath: 'seen' }, { fieldPath: 'want' }] },
        where: { fieldFilter: { field: { fieldPath: 'seasonHint' }, op: 'EQUAL', value: { stringValue: season } } },
      },
    }),
    signal,
    cache: 'no-store',
    credentials: 'omit',
  });
  if (!response.ok) throw new Error('The guest tally is unavailable.');
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) throw new Error('Unexpected guest tally format.');
  return (rows as ProjectedRow[]).flatMap((row) => {
    if (!row?.document) return [];
    return [{ seen: filmIds(row.document.fields?.seen), want: filmIds(row.document.fields?.want) }];
  });
}

/** One fresh read for a new browser. The curated film order is a safe fallback offline or if the database refuses a read. */
export async function loadGuestPickOrder(timeoutMs = ORDER_TIMEOUT_MS): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let picks: AnonymousPicks[];
    if (import.meta.env.MODE === 'fake') {
      // The dev-only alias reads fixtures, never the real collection.
      const records = await getDocs(collection(db, 'watchlists'));
      picks = records.docs.map((doc) => doc.data())
        .filter((record) => record.seasonHint === show.season)
        .map(({ seen, want }) => ({ seen, want }));
    } else {
      const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
      if (!projectId) return fallback();
      picks = await fetchGuestPicks(projectId, show.season, import.meta.env.VITE_FIREBASE_API_KEY, controller.signal);
    }
    return rankByGuestPicks(FILMS, picks).map((film) => film.id);
  } catch {
    return fallback();
  } finally {
    clearTimeout(timer);
  }
}
