// Outbound requests to job platforms (openspec change 261207-1140).
export { ALLOWED_HOSTS } from './allowed-hosts.js';
export type { AllowedHost } from './allowed-hosts.js';
export { isAllowedHost } from './is-allowed-host.js';
export { OutboundRequestError } from './outbound-request.error.js';
export { fetchJson, safeFetch } from './safe-fetch.js';
export type { SafeFetchOptions, SafeResponse } from './safe-fetch.js';
