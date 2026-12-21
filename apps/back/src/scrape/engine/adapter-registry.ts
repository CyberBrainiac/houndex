import { Inject, Injectable } from '@nestjs/common';
import type { OnModuleInit } from '@nestjs/common';
import { parseEnv } from '../../common/config/env.js';
import { ALLOWED_HOSTS } from '../../common/outbound/allowed-hosts.js';
import type { SiteId } from '../../site-query/site-query.types.js';
import type { SiteAdapter } from './site-adapter.js';

// The adapters of the sites and their start check (openspec change 261217-1331, EN3).

/** The token of the array of all site adapters (scrape.module.ts). */
export const SITE_ADAPTERS = Symbol('SITE_ADAPTERS');

/** A wrong adapter list: the message names the site. */
export class AdapterRegistryError extends Error {
  override name = 'AdapterRegistryError';
}

@Injectable()
export class AdapterRegistry implements OnModuleInit {
  constructor(
    @Inject(SITE_ADAPTERS) private readonly adapters: readonly SiteAdapter[],
  ) {}

  /** The adapter of a site. */
  get(site: SiteId): SiteAdapter {
    const adapter = this.adapters.find((a) => a.site === site);
    if (!adapter)
      throw new AdapterRegistryError(`No adapter for the site ${site}`);
    return adapter;
  }

  /**
   * Stops the start of the worker when an enabled site has no adapter or more than one, or
   * when the host of an adapter is not in ALLOWED_HOSTS (SEC-08.1). It runs in onModuleInit,
   * before the queue starts the job handlers in onApplicationBootstrap (EN3).
   */
  onModuleInit(): void {
    for (const site of parseEnv().SCRAPER_SITES) {
      const count = this.adapters.filter((a) => a.site === site).length;
      if (count !== 1) {
        throw new AdapterRegistryError(
          `The site ${site} has ${count} adapters: it needs one (SITE_ADAPTERS)`,
        );
      }
    }
    for (const adapter of this.adapters) {
      const { host, maxConcurrent, minIntervalMs } = adapter.host;
      const allowed = ALLOWED_HOSTS.some(
        (h) =>
          h.host === host &&
          h.maxConcurrent === maxConcurrent &&
          h.minIntervalMs === minIntervalMs,
      );
      if (!allowed) {
        throw new AdapterRegistryError(
          `The host of the adapter of the site ${adapter.site} is not in ALLOWED_HOSTS with the same limits`,
        );
      }
    }
  }
}
