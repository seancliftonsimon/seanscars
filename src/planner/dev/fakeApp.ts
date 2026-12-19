/*
 * Dev-only stand-ins for `firebase/app` and `firebase/auth` (see
 * fakeFirestore.ts). Initializing shows a small "Fake data" badge so a
 * screenshot can never be mistaken for the real planner.
 *
 * Auth starts signed in as an invented organizer. `?signedIn=no` starts signed
 * out (Sign in with Google then signs in at once); `?organizer=no` makes the
 * invented account a non-organizer (see fakeFirestore.ts).
 */

export function initializeApp(_config?: unknown) {
  void _config;
  try {
    const badge = document.createElement('div');
    const scenario = new URLSearchParams(window.location.search).get('scenario') ?? 'invites';
    badge.textContent = `Fake data · ${scenario}`;
    badge.setAttribute('aria-hidden', 'true');
    badge.style.cssText =
      'position:fixed;left:50%;top:2px;transform:translateX(-50%);z-index:9999;padding:2px 8px;border-radius:999px;' +
      'font:600 11px/18px Inter,sans-serif;background:#7c3aed;color:#fff;opacity:.85;pointer-events:none';
    badge.dataset.fakeBadge = 'true';
    document.addEventListener('DOMContentLoaded', () => document.body.appendChild(badge));
    if (document.body) document.body.appendChild(badge);
  } catch {
    // No DOM (tests).
  }
  return { name: 'fake' };
}

export interface FakeUser {
  uid: string;
  email: string;
  displayName: string;
}

export const FAKE_ORGANIZER: FakeUser = { uid: 'fake-organizer', email: 'organizer@example.com', displayName: 'Fake Organizer' };

function startSignedIn(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('signedIn') !== 'no';
  } catch {
    return false;
  }
}

const fakeAuth: { currentUser: FakeUser | null } = { currentUser: startSignedIn() ? FAKE_ORGANIZER : null };
const authListeners = new Set<(user: FakeUser | null) => void>();

function notifyAuth() {
  for (const l of authListeners) l(fakeAuth.currentUser);
}

export function getAuth(_app?: unknown) {
  void _app;
  return fakeAuth;
}

export function onAuthStateChanged(_auth: unknown, next: (user: FakeUser | null) => void) {
  void _auth;
  authListeners.add(next);
  const timer = setTimeout(() => next(fakeAuth.currentUser), 0);
  return () => {
    clearTimeout(timer);
    authListeners.delete(next);
  };
}

export class GoogleAuthProvider {}

export async function signInWithPopup(_auth: unknown, _provider: unknown) {
  void _auth;
  void _provider;
  fakeAuth.currentUser = FAKE_ORGANIZER;
  notifyAuth();
  return { user: FAKE_ORGANIZER };
}

export async function signOut(_auth: unknown) {
  void _auth;
  fakeAuth.currentUser = null;
  notifyAuth();
}
