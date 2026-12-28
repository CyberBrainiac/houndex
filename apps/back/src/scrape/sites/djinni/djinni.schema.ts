import { parseKyivDateTime } from '@repo/shared';
import { z } from 'zod';

// The card of a Djinni result page: one JSON-LD `JobPosting` (openspec change 261217-1344,
// DJ4, DJ5). zod removes the keys that are not declared, so only these fields go to `raw`
// (SEC-08.5).

/** The link of a vacancy: `https://djinni.co/jobs/<number>-<slug>/`. */
const VACANCY_URL = /^https:\/\/djinni\.co\/jobs\/\d{1,18}-[^/?#\s]*\/$/;

/** A city or the cities of a place. The site gives a list, often empty. */
const locality = z.union([z.string(), z.array(z.string())]).nullish();

/** One place of the vacancy. */
const place = z.object({
  address: z.object({ addressLocality: locality }).nullish(),
});

/** A salary amount: a number, or missing. */
const amount = z.number().nullish();

export const cardSchema = z.object({
  identifier: z.number().int().min(1),
  title: z.string(),
  url: z.string().regex(VACANCY_URL),
  description: z.string(),
  /** Kyiv time with no offset, for example `2026-12-16T16:22:17.562600`. */
  datePosted: z.string().refine((value) => parseKyivDateTime(value) !== null, {
    error: 'must be a local date and time',
  }),
  hiringOrganization: z.object({ name: z.string() }).nullish(),
  category: z.string().nullish(),
  jobLocationType: z.string().nullish(),
  jobLocation: z.union([place, z.array(place)]).nullish(),
  experienceRequirements: z
    .object({ monthsOfExperience: z.number().min(0).nullish() })
    .nullish(),
  baseSalary: z
    .object({
      currency: z.string(),
      value: z.object({
        minValue: amount,
        maxValue: amount,
        unitText: z.string(),
      }),
    })
    .nullish(),
});

export type DjinniCard = z.output<typeof cardSchema>;
