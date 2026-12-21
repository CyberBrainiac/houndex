import { res } from '../test-utils.js';
import { classifyResponse } from './classify-response.js';
import type { ResponseExpectation } from './classify-response.js';
import { ScrapeError } from './scrape.error.js';

// Unit tests of change 261217-1330. Names come from
// openspec/changes/261217-1330-scrape-errors/specs/scrape-errors/spec.md.

const list: ResponseExpectation = { kind: 'list', contentTypes: ['text/html'] };
const detail: ResponseExpectation = {
  kind: 'detail',
  contentTypes: ['text/html'],
};

/** The result as a ScrapeError of the kind. */
function expectKind(result: unknown, kind: string): ScrapeError {
  expect(result).toBeInstanceOf(ScrapeError);
  expect((result as ScrapeError).kind).toBe(kind);
  return result as ScrapeError;
}

describe('Block response', () => {
  it('Status 403 is a block', () => {
    const response = res(403);

    const error = expectKind(classifyResponse(response, list), 'block');

    // The engine saves this response as a snapshot.
    expect(error.response).toBe(response);
  });

  it('Challenge page with status 200 is a block', () => {
    const result = classifyResponse(
      res(200, {}, '<title>Just a moment...</title>'),
      list,
    );

    expectKind(result, 'block');
  });

  it('Redirect to a login page is a block', () => {
    const result = classifyResponse(
      res(200, {}, '<html></html>', 'https://jobs.example/login?next=/list'),
      list,
    );

    expectKind(result, 'block');
  });

  it('Block sign of the adapter is a block', () => {
    const detectBlock = vi.fn(() => true);
    const response = res(200);

    const result = classifyResponse(response, { ...list, detectBlock });

    expectKind(result, 'block');
    expect(detectBlock).toHaveBeenCalledWith(response);
  });
});

describe('Status classes', () => {
  it('Status 429 is an overload with its wait', () => {
    const result = classifyResponse(res(429, { 'retry-after': '60' }), list);

    expect(expectKind(result, 'overload').retryAfterMs).toBe(60_000);
  });

  it('Status 502 is a server error', () => {
    expectKind(classifyResponse(res(502), list), 'server');
  });

  it('Missing result page is list-not-found', () => {
    expectKind(classifyResponse(res(404), list), 'list-not-found');
  });

  it('Missing vacancy page is not found', () => {
    expect(classifyResponse(res(410), detail)).toEqual({ class: 'notFound' });
  });

  it('Other status is unexpected', () => {
    expectKind(classifyResponse(res(418), list), 'unexpected');
  });
});

describe('Content type check', () => {
  it('Wrong content type is refused', () => {
    const response = res(200, { 'content-type': 'text/html; charset=utf-8' });

    const result = classifyResponse(response, {
      kind: 'list',
      contentTypes: ['application/json'],
    });

    expectKind(result, 'type');
    // The same response is ok when its media type is allowed.
    expect(classifyResponse(response, list)).toEqual({ class: 'ok' });
  });
});
