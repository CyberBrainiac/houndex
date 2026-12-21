import type { SafeResponse } from '../../common/outbound/index.js';

// The error of a scrape request (openspec change 261217-1330, SE1). It is not a
// CustomException: a scrape error never goes to a client.

/** The kinds of design.md §2 of change 261217-1330. The run log writes the kind to `error_kind`. */
export type ScrapeErrorKind =
  | 'network'
  | 'server'
  | 'overload'
  | 'block'
  | 'list-not-found'
  | 'layout'
  | 'type'
  | 'unexpected'
  | 'internal';

export interface ScrapeErrorOptions {
  /** The wait of `Retry-After` of an overload, in ms. */
  readonly retryAfterMs?: number;
  /** The response that gave the error: the engine saves a block or a layout response (SE7). */
  readonly response?: SafeResponse;
  readonly cause?: unknown;
}

export class ScrapeError extends Error {
  override name = 'ScrapeError';
  readonly retryAfterMs?: number;
  /**
   * Not enumerable: pg-boss and the logs copy the enumerable fields of an error, and the
   * response has the cookies and the body of the site (SEC-10.6).
   */
  declare readonly response?: SafeResponse;

  constructor(
    readonly kind: ScrapeErrorKind,
    message: string,
    options: ScrapeErrorOptions = {},
  ) {
    super(message, { cause: options.cause });
    if (options.retryAfterMs !== undefined) {
      this.retryAfterMs = options.retryAfterMs;
    }
    Object.defineProperty(this, 'response', {
      value: options.response,
      enumerable: false,
    });
  }
}

/** The path of a URL with no query string, for a message or a log (SEC-10.6). */
export function pathOf(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.host}${parsed.pathname}`;
  } catch {
    return '-';
  }
}
