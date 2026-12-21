import { collapseSpaces } from '@repo/shared';
import type { PostingDraft } from '../scrape/engine/posting-draft.js';

// The dedup key of a new posting: the same key on two sites is the same vacancy
// (openspec change 261217-1354, CD2, design.md §2).

/** The size of `vacancy.dedup_key` (CD1). */
const DEDUP_KEY_MAX = 520;

/** The quotes and apostrophes of a company name, also the Ukrainian ones. */
const QUOTES = /[«»"'’‘“”„ʼ`]/g;
/** The legal forms as whole words: \b knows only Latin letters, so the look-arounds use \p{L}. */
const LEGAL_FORMS =
  /(?<![\p{L}\p{N}])(?:тов|тзов|фоп|пп|прат|пат|llc|inc|ltd|gmbh|corp|llp)(?![\p{L}\p{N}])/gu;

/** The date in Kyiv time as `YYYY-MM-DD`. */
const kyivDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Kyiv',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function normalizeCompany(company: string): string {
  const text = company
    .toLowerCase()
    .replace(QUOTES, '')
    .replace(/[.,]/g, ' ')
    .replace(LEGAL_FORMS, ' ');
  return collapseSpaces(text).trim();
}

function normalizeTitle(title: string): string {
  return collapseSpaces(title.toLowerCase().replace(/[–—]/g, '-')).trim();
}

/** The date of the publication in Kyiv time, from the parts: the format of a locale can change. */
function kyivDay(date: Date): string {
  const parts = Object.fromEntries(
    kyivDate.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/**
 * `named:<company>|<title>`, or `anon:<title>|<Kyiv date>` for a draft with no company or a
 * company of only a legal form. At most 520 characters (CD2).
 */
export function dedupKey(
  draft: Pick<PostingDraft, 'companyName' | 'title' | 'publishedAt'>,
): string {
  const company = normalizeCompany(draft.companyName ?? '');
  const title = normalizeTitle(draft.title);
  const key = company
    ? `named:${company}|${title}`
    : `anon:${title}|${kyivDay(draft.publishedAt)}`;
  // Characters, not UTF-16 units: varchar counts characters.
  return Array.from(key).slice(0, DEDUP_KEY_MAX).join('');
}

/** True for a key of a draft with no company (CD4). */
export function isAnonymousKey(key: string): boolean {
  return key.startsWith('anon:');
}
