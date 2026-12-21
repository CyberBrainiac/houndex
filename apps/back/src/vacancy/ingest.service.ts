import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { PostingDraft } from '../scrape/engine/posting-draft.js';
import { FRESH_DAYS } from '../scrape/engine/stop-rules.js';
import type {
  DraftState,
  FeedMatch,
  VacancySink,
} from '../scrape/engine/vacancy-sink.js';
import type { SiteId, SiteQuery } from '../site-query/site-query.types.js';
import { contentHash } from './content-hash.js';
import { dedupKey, isAnonymousKey } from './dedup-key.js';
import { keywordPattern } from './keyword-pattern.js';

// The vacancy ingest: the postings of the sites and their matches
// (openspec change 261217-1337, VI2–VI11, design.md §3), and the link of a new posting to the
// vacancy of the same key on another site (openspec change 261217-1354, CD3–CD6).

const DAY_MS = 24 * 60 * 60 * 1000;

/** The result of the transaction of one draft. */
interface SavedDraft {
  readonly state: DraftState;
  /** The candidate vacancy that a new posting links to (CD4). */
  readonly linkedTo?: number;
}

/** The row of a known posting, locked for the transaction. */
interface KnownPosting {
  readonly id: number;
  readonly vacancyId: number;
  readonly contentHash: string;
  readonly status: string;
}

/** The scraped fields of a draft: a new or a changed posting gets all of them (VI5). */
function scrapedFields(draft: PostingDraft, hash: string) {
  return {
    url: draft.url,
    title: draft.title,
    companyName: draft.companyName,
    salaryMin: draft.salary?.min ?? null,
    salaryMax: draft.salary?.max ?? null,
    salaryCurrency: draft.salary?.currency ?? null,
    salaryPeriod: draft.salary?.period ?? null,
    cities: draft.cities,
    categories: draft.categories,
    remote: draft.remote,
    experienceYears: draft.experienceYears,
    englishLevel: draft.englishLevel,
    description: draft.description,
    hrEmail: draft.hrEmail,
    raw: draft.raw as Prisma.InputJsonObject,
    contentHash: hash,
  };
}

/** The sink of the scrape engine: it owns the database rules of the postings (VI2). */
@Injectable()
export class IngestService implements VacancySink {
  private readonly logger = new Logger(IngestService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** The IDs of the list that have no posting of the site (VI8). */
  async needDetail(
    site: SiteId,
    externalIds: readonly string[],
  ): Promise<Set<string>> {
    if (externalIds.length === 0) return new Set();
    const known = await this.prisma.vacancyPosting.findMany({
      where: { site, externalId: { in: [...externalIds] } },
      select: { externalId: true },
    });
    const knownIds = new Set(known.map((posting) => posting.externalId));
    return new Set(externalIds.filter((id) => !knownIds.has(id)));
  }

  /** Writes each draft in its own transaction, and gives the states in the draft order (VI3). */
  async save(
    site: SiteId,
    siteQueryId: number | null,
    drafts: readonly PostingDraft[],
  ): Promise<DraftState[]> {
    const states: DraftState[] = [];
    for (const draft of drafts) {
      states.push(await this.saveOne(site, siteQueryId, draft));
    }
    const count = (state: DraftState) =>
      states.filter((value) => value === state).length;
    // The site, the IDs and the counts only: no vacancy text (VI11, SEC-10.6).
    this.logger.debug({
      event: 'ingest',
      site,
      queryId: siteQueryId,
      new: count('new'),
      changed: count('changed'),
      unchanged: count('unchanged'),
    });
    return states;
  }

  /**
   * The active fresh postings of the site with the keyword as a whole word in the title or in
   * a category get a match row of the site query (VI9, VI10).
   */
  async matchFeed(
    site: SiteId,
    siteQuery: SiteQuery,
    newSince: Date,
  ): Promise<FeedMatch> {
    const now = new Date();
    const freshSince = new Date(now.getTime() - FRESH_DAYS * DAY_MS);
    const pattern = keywordPattern(siteQuery.keyword);
    // A data-modifying WITH runs also when the main query does not read it.
    const rows = await this.prisma.$queryRaw<FeedMatch[]>`
      WITH hits AS (
        SELECT p.id, p.first_seen_at
        FROM vacancy_posting p
        WHERE p.site = ${site}::"Site"
          AND p.status = 'active'
          AND coalesce(p.site_updated_at, p.published_at) > ${freshSince}
          AND (
            lower(p.title) ~ ${pattern}
            OR EXISTS (
              SELECT 1 FROM unnest(p.categories) AS c(name)
              WHERE lower(c.name) ~ ${pattern}
            )
          )
      ), added AS (
        INSERT INTO posting_match (site_query_id, posting_id, created_at)
        SELECT ${siteQuery.id}, hits.id, ${now} FROM hits
        ON CONFLICT DO NOTHING
      )
      SELECT
        count(*)::int AS found,
        (count(*) FILTER (WHERE first_seen_at >= ${newSince}))::int AS "newCount"
      FROM hits`;
    const [row] = rows;
    return { found: row?.found ?? 0, newCount: row?.newCount ?? 0 };
  }

  /** One draft: read with a lock, then insert or update, then the match row (design.md §3). */
  private async saveOne(
    site: SiteId,
    siteQueryId: number | null,
    draft: PostingDraft,
  ): Promise<DraftState> {
    const now = new Date();
    const hash = contentHash(draft);
    // One site job at a time gives one writer for each site. The unique index on
    // (site, external_id) is the last guard: a violation fails the transaction (VI3).
    const saved = await this.prisma.$transaction(
      async (tx): Promise<SavedDraft> => {
        const [known] = await tx.$queryRaw<KnownPosting[]>`
          SELECT id, vacancy_id AS "vacancyId", content_hash AS "contentHash",
            status::text AS status
          FROM vacancy_posting
          WHERE site = ${site}::"Site" AND external_id = ${draft.externalId}
          FOR UPDATE`;
        let postingId: number;
        let result: SavedDraft;
        if (known) {
          postingId = known.id;
          result = {
            state: await this.updateKnown(tx, known, draft, hash, now),
          };
        } else {
          const added = await this.insertNew(tx, site, draft, hash, now);
          postingId = added.postingId;
          result = { state: 'new', linkedTo: added.linkedTo };
        }
        if (siteQueryId !== null) {
          await tx.postingMatch.createMany({
            data: [{ siteQueryId, postingId, createdAt: now }],
            skipDuplicates: true,
          });
        }
        return result;
      },
    );
    if (saved.linkedTo !== undefined) {
      // After the commit: the IDs only, no title and no company (CD6, SEC-10.6).
      this.logger.debug({
        event: 'dedup',
        message: `Posting ${site}/${draft.externalId} linked to vacancy ${saved.linkedTo}`,
      });
    }
    return saved.state;
  }

  /**
   * A new posting: it links to the candidate vacancy of its dedup key, or to a new vacancy
   * with the key (VI4, CD3, CD4).
   */
  private async insertNew(
    tx: Prisma.TransactionClient,
    site: SiteId,
    draft: PostingDraft,
    hash: string,
    now: Date,
  ): Promise<{ postingId: number; linkedTo?: number }> {
    const key = dedupKey(draft);
    // The search and the insert of one key run one at a time; other keys do not wait.
    // PostgreSQL frees the lock at the end of the transaction (CD3).
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}::text, 0))`;
    const candidate = await this.findCandidate(tx, site, key, now);
    let vacancyId: number;
    if (candidate) {
      vacancyId = candidate.id;
      await tx.vacancy.update({
        where: { id: vacancyId },
        data: { lastSeenAt: now },
      });
    } else {
      const vacancy = await tx.vacancy.create({
        data: { lastSeenAt: now, dedupKey: key },
        select: { id: true },
      });
      vacancyId = vacancy.id;
    }
    const posting = await tx.vacancyPosting.create({
      data: {
        site,
        externalId: draft.externalId,
        vacancyId,
        ...scrapedFields(draft, hash),
        publishedAt: draft.publishedAt,
        siteUpdatedAt: draft.updatedAt,
        firstSeenAt: now,
        lastSeenAt: now,
        contentChangedAt: now,
      },
      select: { id: true },
    });
    return {
      postingId: posting.id,
      ...(candidate && { linkedTo: candidate.id }),
    };
  }

  /**
   * The vacancy of the key that someone saw in the last 14 days, the latest first. A repost
   * after months is a new vacancy. For an anonymous key, a vacancy with a posting of the same
   * site is another employer (CD4).
   */
  private findCandidate(
    tx: Prisma.TransactionClient,
    site: SiteId,
    key: string,
    now: Date,
  ): Promise<{ id: number } | null> {
    return tx.vacancy.findFirst({
      where: {
        dedupKey: key,
        lastSeenAt: { gt: new Date(now.getTime() - FRESH_DAYS * DAY_MS) },
        ...(isAnonymousKey(key) && { postings: { none: { site } } }),
      },
      orderBy: [{ lastSeenAt: 'desc' }, { id: 'desc' }],
      select: { id: true },
    });
  }

  /** New dates always; new fields only for a new hash or a closed posting (VI5). */
  private async updateKnown(
    tx: Prisma.TransactionClient,
    known: KnownPosting,
    draft: PostingDraft,
    hash: string,
    now: Date,
  ): Promise<DraftState> {
    const changed = known.contentHash !== hash || known.status === 'closed';
    await tx.vacancyPosting.update({
      where: { id: known.id },
      data: {
        lastSeenAt: now,
        publishedAt: draft.publishedAt,
        siteUpdatedAt: draft.updatedAt,
        ...(changed && {
          ...scrapedFields(draft, hash),
          contentChangedAt: now,
          status: 'active',
        }),
      },
    });
    await tx.vacancy.update({
      where: { id: known.vacancyId },
      data: { lastSeenAt: now },
    });
    return changed ? 'changed' : 'unchanged';
  }
}
