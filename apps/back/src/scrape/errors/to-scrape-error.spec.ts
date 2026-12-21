import { OutboundRequestError } from '../../common/outbound/index.js';
import { nodeError } from '../test-utils.js';
import { ScrapeError } from './scrape.error.js';
import { toScrapeError } from './to-scrape-error.js';

// Unit tests of change 261217-1330. Names come from
// openspec/changes/261217-1330-scrape-errors/specs/scrape-errors/spec.md.

/** The result as a ScrapeError of the kind. */
function expectKind(result: unknown, kind: string): void {
  expect(result).toBeInstanceOf(ScrapeError);
  expect((result as ScrapeError).kind).toBe(kind);
}

describe('Errors of the request', () => {
  it('Timeout is a network error', () => {
    const result = toScrapeError(
      new OutboundRequestError('TIMEOUT', 'jobs.example'),
    );

    expectKind(result, 'network');
  });

  it('Connection reset is a network error', () => {
    expectKind(toScrapeError(nodeError('ECONNRESET')), 'network');
  });

  it('Redirect to another host is unexpected', () => {
    const result = toScrapeError(
      new OutboundRequestError('HOST_NOT_ALLOWED', 'evil.example'),
    );

    expectKind(result, 'unexpected');
  });
});
