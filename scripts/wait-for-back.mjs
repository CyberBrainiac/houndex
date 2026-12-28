import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

// `pnpm dev` runs this script before the front app starts (openspec change 261224-1117).

const DEFAULT_URL = 'http://localhost:3000';
const TIMEOUT_MS = 60_000;
const INTERVAL_MS = 300;
const REQUEST_TIMEOUT_MS = 2_000;

/** True when `GET /health` returns a successful response. */
async function isHealthy(url) {
  try {
    const response = await fetch(`${url}/health`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return response.ok;
  } catch {
    // The back app does not listen yet.
    return false;
  }
}

/** Waits for the health route. Returns false when the time limit ends first (SO2, SO3). */
export async function waitForBack(
  url,
  { timeoutMs = TIMEOUT_MS, intervalMs = INTERVAL_MS } = {},
) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await isHealthy(url)) return true;
    await sleep(intervalMs);
  }
  return false;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const url = process.env.NEXT_PUBLIC_API_URL || DEFAULT_URL;
  console.log(`The front app waits for the back app: ${url}/health`);
  // No error exit code: a failed task stops `pnpm dev` (SO3).
  if (await waitForBack(url)) console.log('The back app is ready.');
  else
    console.warn(
      `The back app did not answer in ${TIMEOUT_MS / 1000} seconds. The front app starts without it.`,
    );
}
