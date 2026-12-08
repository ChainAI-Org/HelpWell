/** Estimates: a number and a unit in, text like "3 days" out, and older text read back. */

import { describe, expect, it } from 'vitest';
import { formatEstimate, parseEstimate } from '../src/estimate.js';

describe('estimates', () => {
  it('saves a number and a unit as text', () => {
    expect(formatEstimate('3', 'days')).toBe('3 days');
    expect(formatEstimate('1', 'points')).toBe('1 point');
    expect(formatEstimate('1,5', 'hours')).toBe('1.5 hours');
    expect(formatEstimate('', 'days')).toBeNull();
    expect(formatEstimate('0', 'weeks')).toBeNull();
    expect(formatEstimate('abc', 'days')).toBeNull();
  });

  it('reads saved and older free-text estimates', () => {
    expect(parseEstimate('3 days')).toEqual({ amount: '3', unit: 'days' });
    expect(parseEstimate('5 points')).toEqual({ amount: '5', unit: 'points' });
    expect(parseEstimate('2h')).toEqual({ amount: '2', unit: 'hours' });
    expect(parseEstimate('8 sp')).toEqual({ amount: '8', unit: 'points' });
    expect(parseEstimate('2')).toEqual({ amount: '2', unit: 'days' });
    expect(parseEstimate('soon')).toEqual({ amount: '', unit: 'days' });
    expect(parseEstimate(null)).toEqual({ amount: '', unit: 'days' });
  });
});
