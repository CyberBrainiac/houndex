import { Injectable } from '@nestjs/common';
import { appendFile, mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from '../common/config/env.js';
import { isDevelopment } from '../common/environment.js';
import type { SafeResponse } from '../common/outbound/index.js';
import type { RunContext } from './site-query-runner.js';

// The saved pages of the scraper, for a developer (openspec change 261223-1517).

/** `apps/back/scraped-pages/`: the path is the same from `src/` and from `dist/` (PF2). */
export const SAVED_PAGES_FOLDER = fileURLToPath(
  new URL('../../scraped-pages/', import.meta.url),
);

/** The list of the pages in the folder of a run (PF4). */
const LIST_FILE = 'pages.jsonl';

export type SavedPagesRun = Pick<RunContext['run'], 'id' | 'site'>;

/** The type of the file. A response with no known type is a text file (PF3). */
function fileType(contentType: string | null): string {
  const types = ['html', 'xml', 'json'];
  return types.find((type) => contentType?.includes(type)) ?? 'txt';
}

@Injectable()
export class SavedPagesService {
  /** The files can have HR contacts, so no server saves them (PF1, SEC-10.6). */
  private readonly on =
    isDevelopment() && parseEnv().SCRAPER_SAVE_PAGES === 'true';

  constructor(private readonly folder: string) {}

  /**
   * Saves the body of the response as one file, and its data as one line of `pages.jsonl`.
   * The requests of a run go one after another, so the files of the folder give the next number.
   */
  async save(
    run: SavedPagesRun,
    siteQueryId: number | null,
    response: SafeResponse,
  ): Promise<void> {
    if (!this.on) return;
    const folder = path.join(this.folder, run.site, `run-${run.id}`);
    await mkdir(folder, { recursive: true });
    const saved = (await readdir(folder)).filter((name) => name !== LIST_FILE);

    const contentType = response.headers['content-type']?.toString() ?? null;
    const number = String(saved.length + 1).padStart(3, '0');
    const source = siteQueryId === null ? 'feed' : `q${siteQueryId}`;
    const file = `${number}-${source}-${response.status}.${fileType(contentType)}`;
    await writeFile(path.join(folder, file), response.body);

    // No other header: a header can have a cookie (PF6).
    const line = JSON.stringify({
      file,
      time: new Date().toISOString(),
      siteQueryId,
      url: response.url,
      status: response.status,
      contentType,
    });
    await appendFile(path.join(folder, LIST_FILE), `${line}\n`);
  }
}
