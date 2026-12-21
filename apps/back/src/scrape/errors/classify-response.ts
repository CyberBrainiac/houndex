import { parseRetryAfter } from '@repo/shared';
import type { SafeResponse } from '../../common/outbound/index.js';
import { pathOf, ScrapeError } from './scrape.error.js';

// The class of a response of a site (openspec change 261217-1330, SE2, design.md §3).

export interface ResponseExpectation {
  /** A result page (or a feed page), or a vacancy page. */
  readonly kind: 'list' | 'detail';
  /** The allowed media types, in lower case, for example `text/html`. */
  readonly contentTypes: readonly string[];
  /** The own captcha or login page of the site (the adapter). */
  readonly detectBlock?: (response: SafeResponse) => boolean;
}

export type ResponseClass = { readonly class: 'ok' | 'notFound' } | ScrapeError;

/** The body checks of a block read only this part of the body. */
const BLOCK_BODY_BYTES = 16 * 1024;
const BLOCK_TEXTS = [
  'Just a moment...',
  'cf-chl-',
  'Enable JavaScript and cookies to continue',
];
const OVERLOAD = new Set([429, 503]);
const SERVER = new Set([500, 502, 504]);
const NOT_FOUND = new Set([404, 410]);

/** The first value of a header. Node.js gives the names in lower case. */
function headerOf(response: SafeResponse, name: string): string | undefined {
  const value = response.headers[name];
  return Array.isArray(value) ? value[0] : value;
}

/** The media type of `Content-Type`, in lower case, with no parameters. */
function mediaTypeOf(response: SafeResponse): string {
  return (headerOf(response, 'content-type') ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase();
}

/** Row 1 of design.md §3. */
function isBlock(response: SafeResponse, expect: ResponseExpectation): boolean {
  if (response.status === 403) return true;
  if (headerOf(response, 'cf-mitigated') !== undefined) return true;
  const start = response.body.subarray(0, BLOCK_BODY_BYTES).toString('utf8');
  if (BLOCK_TEXTS.some((text) => start.includes(text))) return true;
  let path = '';
  try {
    path = new URL(response.url).pathname.toLowerCase();
  } catch {
    // A response of safeFetch() always has a valid URL.
  }
  if (path.includes('login')) return true;
  return expect.detectBlock?.(response) === true;
}

/**
 * The class of a response: `ok`, `notFound` (a vacancy page only) or a ScrapeError. The checks
 * run in the order of design.md §3, and the first match wins (SE2).
 */
export function classifyResponse(
  response: SafeResponse,
  expect: ResponseExpectation,
): ResponseClass {
  const { status } = response;
  const where = `status ${status} from ${pathOf(response.url)}`;
  if (isBlock(response, expect)) {
    return new ScrapeError('block', `Block: ${where}`, { response });
  }
  if (OVERLOAD.has(status)) {
    const retryAfterMs = parseRetryAfter(
      headerOf(response, 'retry-after') ?? null,
      Date.now(),
    );
    return new ScrapeError('overload', `Overload: ${where}`, {
      response,
      retryAfterMs,
    });
  }
  if (SERVER.has(status)) {
    return new ScrapeError('server', `Server error: ${where}`, { response });
  }
  if (NOT_FOUND.has(status)) {
    if (expect.kind === 'detail') return { class: 'notFound' };
    return new ScrapeError(
      'list-not-found',
      `Result page not found: ${where}`,
      {
        response,
      },
    );
  }
  if (status < 200 || status > 299) {
    return new ScrapeError('unexpected', `Unexpected ${where}`, { response });
  }
  const mediaType = mediaTypeOf(response);
  if (!expect.contentTypes.includes(mediaType)) {
    return new ScrapeError(
      'type',
      `Wrong content type ${mediaType || '-'}: ${where}`,
      { response },
    );
  }
  return { class: 'ok' };
}
