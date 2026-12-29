import { lastDueSlot } from './scrape-cycle.js';

// Unit tests of change 261229-1510. Names come from openspec/specs/scrape-watch/spec.md.

/** The result of `lastDueSlot()` for an ISO time. */
function slotAt(now: string): Date {
  return lastDueSlot(new Date(now));
}

describe('Last due cycle', () => {
  it('Cycle after its deadline is due', () => {
    expect(slotAt('2026-12-29T09:17:00Z')).toEqual(
      new Date('2026-12-29T08:00:00Z'),
    );
    expect(slotAt('2026-12-29T17:17:00Z')).toEqual(
      new Date('2026-12-29T16:00:00Z'),
    );
  });

  it('Cycle before its deadline is not due', () => {
    expect(slotAt('2026-12-29T08:40:00Z')).toEqual(
      new Date('2026-12-28T16:00:00Z'),
    );
    // More than 50 minutes: the deadline itself is not enough.
    expect(slotAt('2026-12-29T08:50:00Z')).toEqual(
      new Date('2026-12-28T16:00:00Z'),
    );
  });

  it('Summer time', () => {
    expect(slotAt('2027-07-01T09:17:00Z')).toEqual(
      new Date('2027-07-01T07:00:00Z'),
    );
  });
});
