import type { SafeResponse } from '../common/outbound/index.js';

// Fakes of the scrape unit tests (openspec changes 261217-1330, 261217-1331).

/** A response of `safeFetch()` with `Content-Type: text/html`, unless the headers say other. */
export function res(
  status: number,
  headers: Record<string, string> = {},
  body: string | Buffer = '',
  url = 'https://jobs.example/list',
): SafeResponse {
  return {
    status,
    headers: { 'content-type': 'text/html', ...headers },
    body: Buffer.isBuffer(body) ? body : Buffer.from(body),
    url,
  };
}

/** An error of Node.js with a `code`, for example `ECONNRESET`. */
export function nodeError(code: string): Error {
  return Object.assign(new Error(`read ${code}`), { code });
}
