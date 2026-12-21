import type { PostingDraft } from '../scrape/engine/posting-draft.js';

// The drafts of the vacancy tests (openspec change 261217-1337). The build skips this file.

/** `draftA` of the scenarios: a valid `dou` draft, with the fields of `overrides`. */
export function draftA(overrides: Partial<PostingDraft> = {}): PostingDraft {
  return {
    site: 'dou',
    externalId: 'a',
    url: 'https://jobs.dou.ua/companies/acme/vacancies/1/',
    title: 'Senior Node.js Developer',
    companyName: 'Acme',
    salary: null,
    cities: ['Київ'],
    categories: [],
    remote: true,
    experienceYears: 3,
    englishLevel: null,
    description: 'Text 1',
    hrEmail: null,
    publishedAt: new Date('2026-12-15T09:00:00Z'),
    updatedAt: null,
    promoted: false,
    raw: { id: 'a' },
    ...overrides,
  };
}

/** A valid `happymonday` draft with the ID, the title and the fields of `overrides`. */
export function feedDraft(
  externalId: string,
  title: string,
  overrides: Partial<PostingDraft> = {},
): PostingDraft {
  return draftA({
    site: 'happymonday',
    externalId,
    url: `https://happymonday.ua/jobs/${externalId}`,
    title,
    raw: { id: Number(externalId) },
    ...overrides,
  });
}
