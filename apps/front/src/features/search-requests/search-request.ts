import {
  collapseSpaces,
  SEARCH_REQUEST_LIMITS as LIMITS,
  type SearchRequest,
} from "@repo/shared";
import { z } from "zod";

// The search request of a customer and the checks of its form
// (openspec changes 261222-0653, SP5, SP8; 261223-1515, RA2, RA3).

/** The body of a save. */
export type SearchRequestInput = Omit<SearchRequest, "id">;

/** The fields of the form. It has no fields for the site filters yet. */
export type SearchRequestFields = Omit<SearchRequestInput, "siteFilters">;

export const LIMIT_TEXT = `You have ${LIMITS.requests} of ${LIMITS.requests} search requests. Delete one to create another.`;

/** One entry on each line. Empty lines and repeated entries go away, with no difference between upper and lower case. */
function entriesOf(text: string): string[] {
  const entries = new Map<string, string>();
  for (const line of text.split("\n")) {
    const entry = collapseSpaces(line).trim();
    const key = entry.toLowerCase();
    if (entry && !entries.has(key)) entries.set(key, entry);
  }
  return [...entries.values()];
}

const entry = z
  .string()
  .max(
    LIMITS.entryLength,
    `Write ${LIMITS.entryLength} characters or fewer on each line.`,
  );
const SALARY_ERROR = `Write a whole number from 1 to ${LIMITS.minSalaryUsd}, or leave the field empty.`;

const formSchema = z.object({
  keywords: z
    .string()
    .transform(entriesOf)
    .pipe(
      z
        .array(entry)
        .min(1, "Write one keyword or more.")
        .max(LIMITS.keywords, `Write ${LIMITS.keywords} keywords or fewer.`),
    ),
  excludeWords: z
    .string()
    .transform(entriesOf)
    .pipe(
      z
        .array(entry)
        .max(
          LIMITS.excludeWords,
          `Write ${LIMITS.excludeWords} words or fewer.`,
        ),
    ),
  minSalaryUsd: z
    .string()
    .trim()
    .regex(/^\d*$/, SALARY_ERROR)
    .transform((text) => (text === "" ? null : Number(text)))
    .refine(
      (salary) =>
        salary === null || (salary >= 1 && salary <= LIMITS.minSalaryUsd),
      SALARY_ERROR,
    ),
});

/** One text for each field with a problem. */
export type SearchRequestErrors = Partial<
  Record<keyof SearchRequestFields, string>
>;

/** Checks the fields of `SearchRequestForm`. */
export function parseSearchRequestForm(
  form: FormData,
): { data: SearchRequestFields } | { errors: SearchRequestErrors } {
  const result = formSchema.safeParse(Object.fromEntries(form));
  if (result.success) return { data: result.data };
  const errors: SearchRequestErrors = {};
  for (const { path, message } of result.error.issues) {
    errors[path[0] as keyof SearchRequestFields] ??= message;
  }
  return { errors };
}
