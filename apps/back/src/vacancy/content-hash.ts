import { createHash } from 'node:crypto';
import type { PostingDraft } from '../scrape/engine/posting-draft.js';

/** The fields of a draft that a user reads. */
type ReadFields = Pick<
  PostingDraft,
  'title' | 'companyName' | 'salary' | 'cities' | 'description'
>;

/**
 * The SHA-256 (hex) of the title, the company, the salary, the cities and the description.
 * A new date or another `raw` does not change it (openspec change 261217-1337, VI6).
 */
export function contentHash(draft: ReadFields): string {
  const { salary } = draft;
  // The keys of the salary in a fixed order: the order of the object does not count.
  const fixedSalary = salary && [
    salary.min,
    salary.max,
    salary.currency,
    salary.period,
  ];
  const fields = [
    draft.title,
    draft.companyName,
    fixedSalary,
    draft.cities,
    draft.description,
  ];
  return createHash('sha256').update(JSON.stringify(fields)).digest('hex');
}
