import { Injectable } from '@nestjs/common';
import type { PostingDraft } from './posting-draft.js';
import type { DraftState, FeedMatch, VacancySink } from './vacancy-sink.js';

/**
 * A sink that writes nothing: no ID needs a vacancy page, each draft is `new`, and a feed
 * match finds nothing. It holds the place of the vacancy ingest (openspec change 261217-1331,
 * EN12).
 */
@Injectable()
export class NoopVacancySink implements VacancySink {
  async needDetail(): Promise<Set<string>> {
    return new Set();
  }

  async save(
    _site: string,
    _siteQueryId: number | null,
    drafts: readonly PostingDraft[],
  ): Promise<DraftState[]> {
    return drafts.map(() => 'new');
  }

  async matchFeed(): Promise<FeedMatch> {
    return { found: 0, newCount: 0 };
  }
}
