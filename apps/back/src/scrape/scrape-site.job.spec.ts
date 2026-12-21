import type { AlertPort } from '../alerts/alert-port.js';
import type { SiteQueryService } from '../site-query/site-query.service.js';
import type { SiteQuery } from '../site-query/site-query.types.js';
import type { RunLogService } from './run-log.service.js';
import { ScrapeSiteJob } from './scrape-site.job.js';
import type { RunResult, SiteQueryRunner } from './site-query-runner.js';

// Unit tests of change 261217-1325. Names come from
// openspec/changes/261217-1325-scrape-runs/specs/scrape-run/spec.md.

const done: RunResult = {
  outcome: 'done',
  totals: { pages: 1, requests: 2, found: 3, newCount: 1 },
};
const siteQuery = { id: 1, site: 'dou', keyword: 'node.js' } as SiteQuery;

/** A mock of RunLogService: each write resolves at once. */
function mockRunLog() {
  return {
    interruptRunning: vi.fn(async () => 0),
    doneQueryIds: vi.fn(async () => new Set<number>()),
    startRun: vi.fn(async () => ({ id: 10, cycleId: 5, site: 'dou' })),
    startQuery: vi.fn(async () => undefined),
    progress: vi.fn(async () => undefined),
    heartbeat: vi.fn(async () => undefined),
    checkpoint: vi.fn(async () => undefined),
    endRun: vi.fn(async () => undefined),
    // The found sums of the cycle.degraded check (openspec change 261217-1355, AL5).
    cycleFound: vi.fn(async () => 3),
    previousCycleFound: vi.fn(async () => null),
  };
}

/** A fake ALERT_PORT (openspec change 261217-1355). */
const send = vi.fn(async () => undefined);
const alerts: AlertPort = { send };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Run heartbeat', () => {
  it('Timer writes the heartbeat in a long site query', async () => {
    const runLog = mockRunLog();
    const siteQueries = { listActive: vi.fn(async () => [siteQuery]) };
    // The site query ends after 130 seconds with no progress() call.
    const runner: SiteQueryRunner = {
      startRun: () => ({
        run: () =>
          new Promise<RunResult>((resolve) =>
            setTimeout(() => resolve(done), 130_000),
          ),
      }),
    };
    const job = new ScrapeSiteJob(
      'dou',
      runLog as unknown as RunLogService,
      siteQueries as unknown as SiteQueryService,
      runner,
      alerts,
    );

    const result = job.handle({
      id: 'job-1',
      data: { kind: 'cycle', site: 'dou', cycleId: 5 },
      signal: new AbortController().signal,
    });
    await vi.advanceTimersByTimeAsync(130_000);
    await result;

    expect(runLog.heartbeat).toHaveBeenCalledTimes(2);
    expect(runLog.heartbeat).toHaveBeenCalledWith(10);
    expect(runLog.checkpoint).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    expect(send).not.toHaveBeenCalled();
  });
});
