import { Test } from '@nestjs/testing';
import type { AllowedHost } from '../../common/outbound/index.js';
import { AdapterRegistry, SITE_ADAPTERS } from './adapter-registry.js';
import { TEST_HOST, testAdapter } from './test-adapter.js';

// Unit tests of change 261217-1331. Names come from
// openspec/changes/261217-1331-scrape-engine/specs/scrape-engine/spec.md.
// The worker start is the init of a module with AdapterRegistry.

/** ALLOWED_HOSTS of the test: a test puts the hosts in it. */
const allowedHosts = vi.hoisted(() => [] as AllowedHost[]);

vi.mock('../../common/outbound/allowed-hosts.js', () => ({
  ALLOWED_HOSTS: allowedHosts,
}));

/** Starts a module with AdapterRegistry and TestAdapter (dou). */
async function startWorker(): Promise<void> {
  const module = await Test.createTestingModule({
    providers: [
      AdapterRegistry,
      { provide: SITE_ADAPTERS, useValue: [testAdapter()] },
    ],
  }).compile();
  try {
    await module.init();
  } finally {
    await module.close();
  }
}

afterEach(() => {
  allowedHosts.length = 0;
  vi.unstubAllEnvs();
});

describe('Adapter registry check', () => {
  it('Missing adapter stops the start', async () => {
    vi.stubEnv('SCRAPER_SITES', 'dou,djinni');
    allowedHosts.push(TEST_HOST);

    await expect(startWorker()).rejects.toThrow(/djinni/);
  });

  it('Host outside the allowlist stops the start', async () => {
    vi.stubEnv('SCRAPER_SITES', 'dou');

    await expect(startWorker()).rejects.toThrow(/dou/);
    // The same adapter passes when its host is in the list.
    allowedHosts.push(TEST_HOST);
    await expect(startWorker()).resolves.toBeUndefined();
  });
});
