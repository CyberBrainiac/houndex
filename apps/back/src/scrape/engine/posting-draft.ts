import { collapseSpaces } from '@repo/shared';
import { z } from 'zod';
import { Site } from '../../generated/prisma/enums.js';

// The common vacancy shape of each adapter (openspec change 261217-1331, EN2, design.md §4).
// The limits match the columns of the vacancy ingest.

const DESCRIPTION_MAX = 50_000;

/** The largest value of a PostgreSQL `integer` column. */
const INTEGER_MAX = 2_147_483_647;

/**
 * A whole number of 0 or more, or null. The maximum fits the salary columns, so a wrong
 * amount makes a bad card, not a failed write (openspec change 261217-1337).
 */
const amount = z.number().int().min(0).max(INTEGER_MAX).nullable();

const salarySchema = z
  .object({
    min: amount,
    max: amount,
    currency: z.enum(['UAH', 'USD', 'EUR']),
    period: z.enum(['month', 'year', 'hour']),
  })
  .refine((salary) => salary.min !== null || salary.max !== null, {
    error: 'min or max must be set',
  })
  .refine(
    (salary) =>
      salary.min === null || salary.max === null || salary.min <= salary.max,
    { error: 'min must not be over max' },
  );

/** At most 20 texts of 1–100 characters. */
const shortTexts = z.array(z.string().trim().min(1).max(100)).max(20);

/** True when the text is an `https:` URL of the host, with no user name or password. */
function isHttpsUrlOf(value: string, host: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname === host &&
      url.username === '' &&
      url.password === ''
    );
  } catch {
    return false;
  }
}

/** The first 50,000 characters, with no cut in a character of two code units. */
function cutDescription(text: string): string {
  if (text.length <= DESCRIPTION_MAX) return text;
  return Array.from(text).slice(0, DESCRIPTION_MAX).join('');
}

/**
 * The schema of a draft of `toPosting()`. `host` is the host of the adapter: a link to
 * another host or a `javascript:` link is refused (SEC-08.5) (EN2).
 */
export function postingDraftSchema(host: string) {
  return z.object({
    site: z.enum(Site),
    externalId: z.string().min(1).max(100),
    url: z
      .string()
      .max(500)
      .refine((value) => isHttpsUrlOf(value, host), {
        error: 'must be an https URL of the adapter host',
      }),
    title: z
      .string()
      .overwrite((value) => collapseSpaces(value).trim())
      .min(1)
      .max(300),
    companyName: z.string().trim().min(1).max(200).nullable(),
    salary: salarySchema.nullable(),
    cities: shortTexts,
    categories: z
      .array(z.string().trim().toLowerCase().min(1).max(100))
      .max(20),
    remote: z.boolean().nullable(),
    experienceYears: z.number().int().min(0).max(30).nullable(),
    englishLevel: z.string().trim().min(1).max(30).nullable(),
    description: z.string().overwrite(cutDescription),
    hrEmail: z.email().max(254).nullable(),
    publishedAt: z.date(),
    updatedAt: z.date().nullable(),
    promoted: z.boolean(),
    raw: z.record(z.string(), z.unknown()),
  });
}

/** A checked draft: the engine gives it to the sink. */
export type PostingDraft = z.output<ReturnType<typeof postingDraftSchema>>;

/** A draft of `toPosting()` before the check. */
export type PostingDraftInput = z.input<ReturnType<typeof postingDraftSchema>>;
