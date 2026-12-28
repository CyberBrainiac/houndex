import { FRESH_DAYS, freshSince, isFreshPosting } from './freshness.js';
import type { FreshnessDates } from './freshness.js';

// Unit tests of change 261217-1358. Names come from
// openspec/changes/261217-1358-freshness-maintenance/specs/vacancy-freshness/spec.md.
// The rows of design.md §2 are in the scenarios of their kind.

const NOW = new Date('2026-12-17T10:00:00Z');

/** A posting with the dates of a row of design.md §2. */
function posting(publishedAt: string, siteUpdatedAt: string | null) {
  const dates: FreshnessDates = {
    publishedAt: new Date(publishedAt),
    siteUpdatedAt: siteUpdatedAt === null ? null : new Date(siteUpdatedAt),
  };
  return dates;
}

describe('Fresh posting', () => {
  it('Recent publication is fresh', () => {
    expect(FRESH_DAYS).toBe(14);
    expect(freshSince(NOW)).toEqual(new Date('2026-12-03T10:00:00Z'));
    expect(isFreshPosting(posting('2026-12-10', null), NOW)).toBe(true);
  });

  it('Recent update makes an old posting fresh', () => {
    expect(isFreshPosting(posting('2026-11-20', '2026-12-14'), NOW)).toBe(true);
  });

  it('Old posting is not fresh', () => {
    expect(isFreshPosting(posting('2026-12-02', null), NOW)).toBe(false);
    // The update date of the site wins, also when it is older than the publication.
    expect(isFreshPosting(posting('2026-12-10', '2026-12-01'), NOW)).toBe(
      false,
    );
    // The limit itself is not after the limit.
    expect(isFreshPosting(posting('2026-12-03T10:00:00Z', null), NOW)).toBe(
      false,
    );
  });
});
