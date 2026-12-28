import { ALLOWED_HOSTS } from './allowed-hosts.js';
import type { AllowedHost } from './allowed-hosts.js';

/**
 * True when ALLOWED_HOSTS has the host with the same limits (SEC-08.1)
 * (openspec change 261223-1521, CA5).
 */
export function isAllowedHost(host: AllowedHost): boolean {
  return ALLOWED_HOSTS.some(
    (h) =>
      h.host === host.host &&
      h.maxConcurrent === host.maxConcurrent &&
      h.minIntervalMs === host.minIntervalMs,
  );
}
