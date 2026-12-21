import type { SafeResponse } from '../common/outbound/index.js';
import type { ResponseExpectation } from './errors/classify-response.js';
import { ScrapeFetcher } from './scrape-fetcher.js';
import type { SafeFetchFn } from './scrape-fetcher.js';
import { nodeError, res } from './test-utils.js';

// Unit tests of change 261217-1330. Names come from
// openspec/changes/261217-1330-scrape-errors/specs/scrape-errors/spec.md.
// The fetcher gets a fake safeFetch(), the fake timers of Vitest and a jitter factor of 1.

const list: ResponseExpectation & { kind: 'list' } = {
  kind: 'list',
  contentTypes: ['text/html'],
};
const request = { url: 'https://jobs.example/list' };

/**
 * A fake safeFetch(): it gives the steps in order and repeats the last one. A step that is an
 * Error is thrown. `times` has the start time of each call.
 */
function fakeFetch(...steps: (SafeResponse | Error)[]) {
  const times: number[] = [];
  const fake = vi.fn<SafeFetchFn>(async () => {
    times.push(Date.now());
    const step = steps.length > 1 ? steps.shift() : steps[0];
    if (step instanceof Error) throw step;
    if (!step) throw new Error('The fake has no step');
    return step;
  });
  return Object.assign(fake, { times });
}

function make(fake: SafeFetchFn, signal = new AbortController().signal) {
  return new ScrapeFetcher({ fetch: fake, signal, jitter: () => 1 });
}

/** The waits between the calls of the fake, in ms. */
function gaps(times: readonly number[]): number[] {
  return times.slice(1).map((time, i) => time - (times[i] ?? 0));
}

/** Runs fetch() to its rejection with the timers, and gives the error. */
async function rejectionOf(call: Promise<unknown>): Promise<unknown> {
  const settled = call.then(
    () => {
      throw new Error('The call did not fail');
    },
    (error: unknown) => error,
  );
  await vi.runAllTimersAsync();
  return settled;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Request retries', () => {
  it('Network error is retried after 2 seconds', async () => {
    const fake = fakeFetch(nodeError('ECONNRESET'), res(200));

    const call = make(fake).fetch(request, list);
    await vi.runAllTimersAsync();
    const response = await call;

    expect(fake).toHaveBeenCalledTimes(2);
    expect(gaps(fake.times)).toEqual([2000]);
    expect(response.status).toBe(200);
  });

  it('Network error stops after 3 retries', async () => {
    const fake = fakeFetch(nodeError('ECONNRESET'));

    const error = await rejectionOf(make(fake).fetch(request, list));

    expect(fake).toHaveBeenCalledTimes(4);
    expect(gaps(fake.times)).toEqual([2000, 8000, 30000]);
    expect(error).toMatchObject({ name: 'ScrapeError', kind: 'network' });
  });

  it('Overload waits for Retry-After', async () => {
    const fake = fakeFetch(res(429, { 'retry-after': '5' }), res(200));

    const call = make(fake).fetch(request, list);
    await vi.runAllTimersAsync();
    await call;

    expect(gaps(fake.times)).toEqual([5000]);
  });

  it('Block is not retried', async () => {
    const fake = fakeFetch(res(403));

    const error = await rejectionOf(make(fake).fetch(request, list));

    expect(fake).toHaveBeenCalledTimes(1);
    expect(error).toMatchObject({ name: 'ScrapeError', kind: 'block' });
  });

  it('Abort stops a retry wait', async () => {
    const fake = fakeFetch(nodeError('ECONNRESET'));
    const controller = new AbortController();
    const reason = new Error('Worker stops');
    const started = Date.now();

    const settled = make(fake, controller.signal)
      .fetch(request, list)
      .catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(1000);
    controller.abort(reason);
    const error = await settled;

    expect(error).toBe(reason);
    expect(Date.now() - started).toBe(1000);
    expect(fake).toHaveBeenCalledTimes(1);
  });
});

describe('Retry budget', () => {
  it('Empty budget stops the retries', async () => {
    const fake = fakeFetch(nodeError('ECONNRESET'));
    const fetcher = make(fake);
    // 6 calls of fetch() make 3 retries each, the 7th makes the retries 19 and 20.
    for (let i = 0; i < 7; i++) {
      await rejectionOf(fetcher.fetch(request, list));
    }
    expect(fake).toHaveBeenCalledTimes(7 + 20);
    fake.mockClear();

    const error = await rejectionOf(fetcher.fetch(request, list));

    expect(fake).toHaveBeenCalledTimes(1);
    expect(error).toMatchObject({ name: 'ScrapeError', kind: 'network' });
  });
});

describe('Pace after an overload', () => {
  it('Overload slows the next requests', async () => {
    const fake = fakeFetch(res(429, { 'retry-after': '1' }), res(200));
    const fetcher = make(fake);
    const first = fetcher.fetch(request, list);
    await vi.runAllTimersAsync();
    await first;
    const firstEnd = Date.now();

    const second = fetcher.fetch(request, list);
    await vi.runAllTimersAsync();
    await second;

    expect(fake).toHaveBeenCalledTimes(3);
    expect((fake.times[2] ?? 0) - firstEnd).toBe(2000);
  });

  it('Pace doubles and stops at 30 seconds', async () => {
    const overload = res(429, { 'retry-after': '0' });
    const fake = fakeFetch(
      overload,
      overload,
      overload,
      overload,
      overload,
      res(200),
    );
    const fetcher = make(fake);
    // The first fetch() gets 4 overloads (1 request and 3 retries), the second gets 1.
    await rejectionOf(fetcher.fetch(request, list));
    const second = fetcher.fetch(request, list);
    await vi.runAllTimersAsync();
    await second;

    expect(fake).toHaveBeenCalledTimes(6);
    expect(fetcher.paceMs).toBe(30_000);
  });
});
