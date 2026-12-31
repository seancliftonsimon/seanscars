import { useCallback, useEffect, useState } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { getDoc } from 'firebase/firestore';
import { auth } from '../../services/firebase';
import { organizerDoc } from '../firestore';
import { errorMessage } from '../errors';

/**
 * Organizer access for reading and filing RSVPs. The passcode only hides the
 * planner; replies need a Firebase sign-in whose uid has a document at
 * `organizers/{uid}` (firestore.rules checks the same document).
 *
 * - `checking`: waiting for Firebase Auth or the organizer document.
 * - `signed-out`: nobody is signed in.
 * - `not-organizer`: signed in, but there is no organizer document for this uid
 *   (or the rules don't allow reading it yet).
 * - `organizer`: confirmed.
 */
export type OrganizerStatus = 'checking' | 'signed-out' | 'not-organizer' | 'organizer';

export interface OrganizerState {
  status: OrganizerStatus;
  /** Shown so the uid can be copied into `organizers/{uid}`. */
  uid: string | null;
  email: string | null;
  /** Why the check failed, when it did. */
  error: string | null;
  signIn: () => Promise<void>;
  signOutOrganizer: () => Promise<void>;
}

interface Check {
  status: OrganizerStatus;
  user: User | null;
  error: string | null;
}

export function useOrganizer(): OrganizerState {
  const [check, setCheck] = useState<Check>({ status: 'checking', user: null, error: null });

  useEffect(() => {
    let current = 0;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      const run = ++current;
      if (!user) {
        setCheck({ status: 'signed-out', user: null, error: null });
        return;
      }
      setCheck({ status: 'checking', user, error: null });
      getDoc(organizerDoc(user.uid)).then(
        (snap) => {
          if (run === current) setCheck({ status: snap.exists() ? 'organizer' : 'not-organizer', user, error: null });
        },
        (err: unknown) => {
          if (run === current) setCheck({ status: 'not-organizer', user, error: errorMessage(err) });
        },
      );
    });
    return () => {
      current += 1;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async () => {
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) {
      setCheck((prev) => ({ ...prev, error: errorMessage(err) }));
    }
  }, []);

  const signOutOrganizer = useCallback(async () => {
    await signOut(auth);
  }, []);

  return {
    status: check.status,
    uid: check.user?.uid ?? null,
    email: check.user?.email ?? null,
    error: check.error,
    signIn,
    signOutOrganizer,
  };
}
