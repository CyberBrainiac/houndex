import { freshSince } from '../../vacancy/freshness.js';
import type { PostingDraft } from './posting-draft.js';
import type { DraftState } from './vacancy-sink.js';

// The stop rules of a site query, checked after each page (openspec change 261217-1331, EN7).
// The loop guard (a next URL that the site query requested before) is in the page loop of
// the engine. There is no limit on the number of pages. A feed has its own rule
// (openspec change 261229-1507, FF2).

export type StopReason = 'last-page' | 'old' | 'unchanged';

export interface PageOutcome {
  readonly nextCursor: string | null;
  /** The valid drafts of the page. */
  readonly drafts: readonly PostingDraft[];
  /** The state of each draft from the sink, in the order of `drafts`. */
  readonly states: readonly DraftState[];
  /** The site query has a `last_scraped_at`. */
  readonly known: boolean;
  readonly now: Date;
}

/** The date of a card for the threshold: `updatedAt`, else `publishedAt`. */
function cardDate(draft: PostingDraft): Date {
  return draft.updatedAt ?? draft.publishedAt;
}

/** The rule that stops the site query after the page, or `null` to read the next page. */
export function stopReason(page: PageOutcome): StopReason | null {
  if (page.nextCursor === null) return 'last-page';
  // A card older than the fresh limit is out of the relevance threshold (MVP-02)
  // (openspec change 261217-1358, FM1).
  const threshold = freshSince(page.now).getTime();
  // A promoted card keeps an old date at the top of a list, so it does not count. A page with
  // no other card also stops: it gives no date to go on.
  const dated = page.drafts.filter((draft) => !draft.promoted);
  if (dated.every((draft) => cardDate(draft).getTime() < threshold)) {
    return 'old';
  }
  if (page.known && page.states.every((state) => state === 'unchanged')) {
    return 'unchanged';
  }
  return null;
}

/**
 * The rule that stops the read of a feed after the page: only the last page. The order of a feed
 * does not tell which vacancies are new, so an old or an unchanged page is not the end.
 */
export function feedStopReason(
  page: Pick<PageOutcome, 'nextCursor'>,
): StopReason | null {
  return page.nextCursor === null ? 'last-page' : null;
}
