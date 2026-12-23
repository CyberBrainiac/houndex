import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { SafeResponse } from '../common/outbound/index.js';
import { SavedPagesService } from './saved-pages.service.js';
import type { SavedPagesRun } from './saved-pages.service.js';
import { res } from './test-utils.js';

// Unit tests of change 261223-1517. Names come from
// openspec/changes/261223-1517-saved-scraper-pages/specs/scrape-engine/spec.md.
// The service writes to a temporary folder in place of apps/back/scraped-pages/.

const RUN: SavedPagesRun = { id: 31, site: 'djinni' };
const URL_1 = 'https://djinni.co/jobs/?all_keywords=nestjs';
const PAGE: SafeResponse = res(
  200,
  {
    'content-type': 'text/html; charset=utf-8',
    'set-cookie': 'sid=secret',
  },
  '<html>1</html>',
  URL_1,
);

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), 'scraped-pages-'));
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('SCRAPER_SAVE_PAGES', 'true');
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(folder, { recursive: true });
});

/** The text of a file of the run. */
function read(file: string): Promise<string> {
  return readFile(path.join(folder, 'djinni', 'run-31', file), 'utf8');
}

describe('Files of the saved pages', () => {
  it('Page is a file and a line', async () => {
    await new SavedPagesService(folder).save(RUN, 12, PAGE);

    expect(await readdir(path.join(folder, 'djinni', 'run-31'))).toEqual([
      '001-q12-200.html',
      'pages.jsonl',
    ]);
    expect(await read('001-q12-200.html')).toBe('<html>1</html>');
    const list = await read('pages.jsonl');
    expect(list.match(/\n/g)).toHaveLength(1);
    expect(JSON.parse(list)).toEqual({
      file: '001-q12-200.html',
      time: expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/),
      siteQueryId: 12,
      url: URL_1,
      status: 200,
      contentType: 'text/html; charset=utf-8',
    });
    expect(list).not.toContain('secret');
  });

  it('Names of the next files', async () => {
    const service = new SavedPagesService(folder);
    await service.save(RUN, 12, PAGE);

    const noType: SafeResponse = { ...PAGE, headers: {} };
    await service.save(
      RUN,
      null,
      res(200, { 'content-type': 'application/json' }),
    );
    await service.save(
      RUN,
      13,
      res(500, { 'content-type': 'application/rss+xml' }),
    );
    await service.save(RUN, 13, noType);

    expect(await readdir(path.join(folder, 'djinni', 'run-31'))).toEqual([
      '001-q12-200.html',
      '002-feed-200.json',
      '003-q13-500.xml',
      '004-q13-200.txt',
      'pages.jsonl',
    ]);
  });

  it('Outside development saves nothing (SEC-10.6)', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    await new SavedPagesService(folder).save(RUN, 12, PAGE);

    expect(await readdir(folder)).toEqual([]);
  });

  it('No variable saves nothing', async () => {
    vi.stubEnv('SCRAPER_SAVE_PAGES', undefined);

    await new SavedPagesService(folder).save(RUN, 12, PAGE);

    expect(await readdir(folder)).toEqual([]);
  });
});
