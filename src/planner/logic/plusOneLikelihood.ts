import type { Invitation, WithId } from '../types';
import { isSeated } from './seats';

export const LIKELIHOODS = ['certain', 'possible', 'unlikely'] as const;
export type Likelihood = typeof LIKELIHOODS[number];
export type Likelihoods = Record<string, Likelihood>;

type PlusOneInvitation = Pick<WithId<Invitation>, 'id' | 'status' | 'plusOnes' | 'plusOneNames'>;

export function plusOneCount(inv?: Pick<Invitation, 'plusOnes'>): number {
  const n = Number(inv?.plusOnes);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

// The position distinguishes multiple seats. A newly assigned name must not
// pick up a previous occupant’s estimate. No name is needed to mark a seat.
export function plusOneKey(inv: PlusOneInvitation, slot: number): string {
  const name = inv.plusOneNames?.[slot]?.trim().toLowerCase().replace(/\s+/g, ' ') ?? '';
  return JSON.stringify([inv.id, slot, name]);
}

export function likelihoodTotals(invitations: PlusOneInvitation[], statuses: Likelihoods) {
  const counts = { certain: 0, possible: 0, unlikely: 0, unmarked: 0 };
  let primary = 0;
  for (const inv of invitations) {
    if (!isSeated(inv.status)) continue;
    primary++;
    for (let slot = 0; slot < plusOneCount(inv); slot++) {
      counts[statuses[plusOneKey(inv, slot)] ?? 'unmarked']++;
    }
  }
  return {
    counts, primary,
    withCertain: primary + counts.certain,
    withPossible: primary + counts.certain + counts.possible,
    all: primary + counts.certain + counts.possible + counts.unlikely + counts.unmarked,
  };
}

export const likelihoodStorageKey = (seasonId: string) => `seanscars:plus-one-likelihood:v1:${seasonId}`;

export function readLikelihoods(raw: string | null): Likelihoods {
  try {
    const parsed: unknown = JSON.parse(raw ?? '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, Likelihood] =>
        LIKELIHOODS.some((value) => value === entry[1]),
      ),
    );
  } catch {
    return {};
  }
}
