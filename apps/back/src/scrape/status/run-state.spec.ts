import type { RunTimes } from './run-state.js';
import { STALE_AFTER_SECONDS, isStale } from './run-state.js';

// Unit tests of change 261217-1357. Names come from
// openspec/changes/261217-1357-scrape-status/specs/scrape-status/spec.md.

const NOW = new Date('2026-12-17T08:30:00Z');

/** A running run of the cycle 12 with a heartbeat 1 minute ago. */
function run(fields: Partial<RunTimes> = {}): RunTimes {
  return {
    status: 'running',
    startedAt: new Date('2026-12-17T08:00:05Z'),
    heartbeatAt: new Date('2026-12-17T08:29:00Z'),
    ...fields,
  };
}

describe('Status of each site', () => {
  it('Run with an old heartbeat is stale', () => {
    expect(
      isStale(run({ heartbeatAt: new Date('2026-12-17T08:26:00Z') }), NOW),
    ).toBe(true);
    // A heartbeat 1 minute ago, or exactly 180 s ago, is not old.
    expect(isStale(run(), NOW)).toBe(false);
    expect(
      isStale(
        run({
          heartbeatAt: new Date(NOW.getTime() - STALE_AFTER_SECONDS * 1000),
        }),
        NOW,
      ),
    ).toBe(false);
    // Only a running run can be stale.
    expect(
      isStale(
        run({
          status: 'failed',
          heartbeatAt: new Date('2026-12-17T08:26:00Z'),
        }),
        NOW,
      ),
    ).toBe(false);
  });
});

describe('Stale check', () => {
  it('Long run is stale after the expiration time', () => {
    expect(
      isStale(
        run({
          startedAt: new Date('2026-12-17T06:20:00Z'),
          heartbeatAt: new Date('2026-12-17T08:29:50Z'),
        }),
        NOW,
      ),
    ).toBe(true);
    // 7200 s after the start is not after the expiration time.
    expect(
      isStale(
        run({
          startedAt: new Date('2026-12-17T06:30:00Z'),
          heartbeatAt: new Date('2026-12-17T08:29:50Z'),
        }),
        NOW,
      ),
    ).toBe(false);
  });
});
