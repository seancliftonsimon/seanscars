import { describe, expect, it } from 'vitest';
import { likelihoodStorageKey, likelihoodTotals, plusOneKey, readLikelihoods } from './plusOneLikelihood';

describe('plus-one estimates', () => {
  const host = { id: 'host', status: 'confirmed' as const, plusOnes: 4, plusOneNames: ['A', 'B', 'C'] };
  const marks = {
    [plusOneKey(host, 0)]: 'certain',
    [plusOneKey(host, 1)]: 'possible',
    [plusOneKey(host, 2)]: 'unlikely',
  } as const;

  it('separates certain, possible, unlikely and unmarked seats without changing RSVP counts', () => {
    expect(likelihoodTotals([
      host,
      { id: 'other', status: 'invited', plusOnes: 0 },
      { id: 'no', status: 'declined', plusOnes: 2 },
      { id: 'off', status: 'not-inviting', plusOnes: 1 },
    ], marks)).toEqual({
      primary: 2, withCertain: 3, withPossible: 4, all: 6,
      counts: { certain: 1, possible: 1, unlikely: 1, unmarked: 1 },
    });
  });

  it('does not count removed seats or give a replacement the previous name’s estimate', () => {
    expect(likelihoodTotals([{ ...host, plusOnes: 1, plusOneNames: ['Different'] }], marks)).toEqual({
      primary: 1, withCertain: 1, withPossible: 1, all: 2,
      counts: { certain: 0, possible: 0, unlikely: 0, unmarked: 1 },
    });
  });

  it('parses only valid saved estimates and scopes saved data by season', () => {
    expect(readLikelihoods(JSON.stringify({ ...marks, invalid: 'perhaps' }))).toEqual(marks);
    expect(readLikelihoods('corrupt')).toEqual({});
    expect(readLikelihoods('["certain"]')).toEqual({});
    expect(likelihoodStorageKey('2027')).not.toBe(likelihoodStorageKey('2026'));
  });
});
