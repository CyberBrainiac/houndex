import { z } from 'zod';

// The shapes of the Happy Monday feed (openspec change 261217-1338, HM3, HM4).
// zod removes the keys that are not declared, so only these fields go to `raw` (SEC-08.5).

/** One feed page: `success`, the jobs and the page numbers. The feed has no next-page field. */
export const feedPageSchema = z.object({
  success: z.literal(true),
  data: z.array(z.unknown()),
  meta: z.object({
    page: z.number().int().min(1),
    per_page: z.number().int().min(1),
    total: z.number().int().min(0),
  }),
});

/** A city or a category of a job. */
const term = z.object({ name: z.string(), slug: z.string() });

/** A list of values. A missing list is empty. */
const values = z.array(z.string()).default([]);

/** An ISO 8601 time with an offset, for example `2026-12-05T12:40:05+00:00`. */
const time = z.iso.datetime({ offset: true });

/** One job of the feed. `company` and `salary` can be missing or `null`. */
export const cardSchema = z.object({
  id: z.number().int().min(1),
  title: z.string(),
  url: z.string(),
  description: z.string(),
  company: z.object({ name: z.string() }).nullish(),
  salary: z
    .object({
      type: z.string(),
      currency: z.string(),
      min: z.string().nullable(),
      max: z.string().nullable(),
    })
    .nullish(),
  cities: z.array(term),
  categories: z.array(term),
  job_format: values,
  job_level: values,
  english_level: values,
  published_at: time,
  updated_at: time,
});

export type HappyMondayCard = z.output<typeof cardSchema>;
