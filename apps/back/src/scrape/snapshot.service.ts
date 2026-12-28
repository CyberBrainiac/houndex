import { Injectable } from '@nestjs/common';
import { gzipSync } from 'node:zlib';
import { PrismaService } from '../common/database/prisma.service.js';
import type { SafeResponse } from '../common/outbound/index.js';
import type { SiteId } from '../site-query/site-query.types.js';
import type { ScrapeErrorKind } from './errors/scrape.error.js';

// The snapshots of a block or a layout change (openspec change 261217-1330, SE7).

/** The run of the snapshot: `RunContext.run` of the site job. */
export interface SnapshotRun {
  readonly id: number;
  readonly cycleId: number | null;
  readonly site: SiteId;
}

/** Only these kinds get a snapshot. */
const SNAPSHOT_KINDS = new Set<ScrapeErrorKind>(['block', 'layout']);
/** The headers that hold the secrets of a session (SEC-10.6). */
const SECRET_HEADERS = new Set(['set-cookie', 'cookie']);
const URL_MAX = 2000;

/** The headers with no cookie and no empty value. */
function safeHeaders(
  headers: SafeResponse['headers'],
): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};
  for (const [name, value] of Object.entries(headers)) {
    if (value === undefined || SECRET_HEADERS.has(name.toLowerCase())) continue;
    result[name] = value;
  }
  return result;
}

@Injectable()
export class SnapshotService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Saves a `block` or `layout` response, at most one for each cycle (or each run with no
   * cycle), site and kind. Gives the ID of the snapshot or of the earlier one; `null` for
   * another kind (SE7).
   */
  async save(
    run: SnapshotRun,
    response: SafeResponse,
    kind: ScrapeErrorKind,
  ): Promise<number | null> {
    if (!SNAPSHOT_KINDS.has(kind)) return null;
    // ON CONFLICT DO NOTHING: the partial unique indexes of the table keep one snapshot.
    const created = await this.prisma.scrapeSnapshot.createManyAndReturn({
      data: [
        {
          runId: run.id,
          cycleId: run.cycleId,
          site: run.site,
          url: response.url.slice(0, URL_MAX),
          status: response.status,
          headers: safeHeaders(response.headers),
          body: gzipSync(response.body),
          errorKind: kind,
        },
      ],
      skipDuplicates: true,
      select: { id: true },
    });
    if (created[0]) return created[0].id;
    const earlier = await this.prisma.scrapeSnapshot.findFirst({
      where:
        run.cycleId === null
          ? { cycleId: null, runId: run.id, errorKind: kind }
          : { cycleId: run.cycleId, site: run.site, errorKind: kind },
      select: { id: true },
      orderBy: { id: 'asc' },
    });
    return earlier?.id ?? null;
  }
}
