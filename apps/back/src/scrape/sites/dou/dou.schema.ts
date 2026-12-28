import { z } from 'zod';

// The card of the DOU RSS search (openspec change 261217-1343, DO4, DO5).
// zod removes the keys that are not declared, so only these fields go to `raw` (SEC-08.5).

/**
 * The link of a vacancy: `https://jobs.dou.ua/companies/<slug>/vacancies/<number>/` with any
 * query string, for example `?utm_source=jobsrss` or `?from=list_hot`. Group 1 is the number.
 */
export const VACANCY_LINK =
  /^https:\/\/jobs\.dou\.ua\/companies\/[^/?#\s]+\/vacancies\/(\d{1,18})\/(?:\?[^#\s]*)?$/;

/** One `item` of the RSS: the texts of its child elements. */
export const cardSchema = z.object({
  title: z.string().trim().min(1).max(500),
  link: z.string().trim().regex(VACANCY_LINK),
  description: z.string(),
  pubDate: z
    .string()
    .trim()
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      error: 'must be a date',
    }),
});

export type DouCard = z.output<typeof cardSchema>;
