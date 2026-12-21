import { HttpException } from '@nestjs/common';
import { OutboundRequestError } from '../../common/outbound/index.js';
import type { OutboundRefusal } from '../../common/outbound/outbound-request.error.js';
import { ScrapeError } from './scrape.error.js';
import type { ScrapeErrorKind } from './scrape.error.js';

// The errors of safeFetch() as scrape errors (openspec change 261217-1330, SE3, design.md §4).

const KIND_OF_REFUSAL: Record<OutboundRefusal, ScrapeErrorKind> = {
  TIMEOUT: 'network',
  INVALID_RESPONSE: 'network',
  RESPONSE_TOO_LARGE: 'type',
  HOST_NOT_ALLOWED: 'unexpected',
  PROTOCOL_NOT_ALLOWED: 'unexpected',
  PRIVATE_ADDRESS: 'unexpected',
  TOO_MANY_REDIRECTS: 'unexpected',
};

/** An error code of Node.js, for example `ECONNRESET`, `ENOTFOUND` or `ERR_TLS_CERT_ALTNAME_INVALID`. */
const NODE_CODE = /^[A-Z][A-Z0-9_]+$/;

/**
 * The ScrapeError of an error of `safeFetch()`. The abort reason of the run signal comes back
 * with no change, and so does a ScrapeError (SE3).
 */
export function toScrapeError(error: unknown, signal?: AbortSignal): unknown {
  if (signal?.aborted && error === signal.reason) return error;
  if (error instanceof ScrapeError) return error;
  if (error instanceof OutboundRequestError) {
    return new ScrapeError(KIND_OF_REFUSAL[error.reason], error.message, {
      cause: error,
    });
  }
  const code = (error as { code?: unknown } | null)?.code;
  // A CustomException also has a `code`: an error code of ERROR_TABLE.
  const nodeError = error instanceof Error && !(error instanceof HttpException);
  if (nodeError && typeof code === 'string' && NODE_CODE.test(code)) {
    return new ScrapeError('network', `Network error ${code}`, {
      cause: error,
    });
  }
  return new ScrapeError('internal', 'Unexpected error of the request', {
    cause: error,
  });
}
