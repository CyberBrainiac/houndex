import { readFileSync } from 'node:fs';
import type { SafeResponse } from '../../src/common/outbound/index.js';
import type { SafeFetchFn } from '../../src/scrape/scrape-fetcher.js';

// The fake sites of the test of the whole search flow (openspec change 261223-1518, FL2).

const HOUR_MS = 3_600_000;

export interface SitePages {
  /** The fake SAFE_FETCH. */
  readonly fetch: SafeFetchFn;
  /** The URLs of all requests, the first one first. */
  readonly requests: string[];
  /** The hosts that answer each request with `403`. */
  readonly blockedHosts: Set<string>;
}

/** The text of a fixture of a site adapter. */
function fixture(file: string): string {
  const url = new URL(`../../src/scrape/sites/${file}`, import.meta.url);
  return readFileSync(url, 'utf8');
}

/**
 * The text with new dates in place of the matches: one hour ago, 2 hours ago, and so on. The
 * feed shows only the vacancies of the last 14 days.
 */
function withNewDates(
  text: string,
  date: RegExp,
  format: (time: Date) => string,
): string {
  let hours = 0;
  return text.replace(date, () => {
    hours += 1;
    return format(new Date(Date.now() - hours * HOUR_MS));
  });
}

/** The search page of Djinni. `datePosted` has no time zone. */
function djinniPage(): string {
  return withNewDates(
    fixture('djinni/fixtures/search-last.html'),
    /(?<="datePosted": ")[^"]+/g,
    (time) => time.toISOString().slice(0, -1),
  );
}

/** The RSS search of DOU. */
function douPage(): string {
  return withNewDates(
    fixture('dou/fixtures/search-node-js.xml'),
    /(?<=<pubDate>)[^<]+/g,
    (time) => time.toUTCString(),
  );
}

/** Answers each search of Djinni and DOU with the fixtures of the site adapters. */
export function sitePages(): SitePages {
  const requests: string[] = [];
  const blockedHosts = new Set<string>();

  const fetch: SafeFetchFn = async (target) => {
    requests.push(target);
    const { host } = new URL(target);
    const answer = (
      status: number,
      type: string,
      body: string,
    ): SafeResponse => ({
      status,
      headers: { 'content-type': type },
      body: Buffer.from(body),
      url: target,
    });
    if (blockedHosts.has(host)) return answer(403, 'text/html', 'Forbidden');
    if (host === 'djinni.co') return answer(200, 'text/html', djinniPage());
    if (host === 'jobs.dou.ua') {
      return answer(200, 'application/rss+xml', douPage());
    }
    throw new Error(`No fake page for ${host}`);
  };
  return { fetch, requests, blockedHosts };
}
