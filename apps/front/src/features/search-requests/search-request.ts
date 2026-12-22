import { collapseSpaces } from "@repo/shared";
import { z } from "zod";

// The search request of a customer and the checks of its form
// (openspec change 261222-0653, SP5, SP8).

export interface SearchRequest {
  id: number;
  keywords: string[];
  /** A vacancy with one of these words in the title does not show. */
  excludeWords: string[];
  minSalaryUsd: number | null;
}

export type SearchRequestInput = Omit<SearchRequest, "id">;

export const MAX_SEARCH_REQUESTS = 2;
export const LIMIT_TEXT = `You have ${MAX_SEARCH_REQUESTS} of ${MAX_SEARCH_REQUESTS} search requests. Delete one to create another.`;

const MAX_KEYWORDS = 10;
const MAX_EXCLUDE_WORDS = 20;
const MAX_ENTRY_LENGTH = 60;
export const MAX_SALARY_USD = 1_000_000;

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
    MAX_ENTRY_LENGTH,
    `Write ${MAX_ENTRY_LENGTH} characters or fewer on each line.`,
  );
const SALARY_ERROR = `Write a whole number from 1 to ${MAX_SALARY_USD}, or leave the field empty.`;

const formSchema = z.object({
  keywords: z
    .string()
    .transform(entriesOf)
    .pipe(
      z
        .array(entry)
        .min(1, "Write one keyword or more.")
        .max(MAX_KEYWORDS, `Write ${MAX_KEYWORDS} keywords or fewer.`),
    ),
  excludeWords: z
    .string()
    .transform(entriesOf)
    .pipe(
      z
        .array(entry)
        .max(MAX_EXCLUDE_WORDS, `Write ${MAX_EXCLUDE_WORDS} words or fewer.`),
    ),
  minSalaryUsd: z
    .string()
    .trim()
    .regex(/^\d*$/, SALARY_ERROR)
    .transform((text) => (text === "" ? null : Number(text)))
    .refine(
      (salary) => salary === null || (salary >= 1 && salary <= MAX_SALARY_USD),
      SALARY_ERROR,
    ),
});

/** One text for each field with a problem. */
export type SearchRequestErrors = Partial<
  Record<keyof SearchRequestInput, string>
>;

/** Checks the fields of `SearchRequestForm`. */
export function parseSearchRequestForm(
  form: FormData,
): { data: SearchRequestInput } | { errors: SearchRequestErrors } {
  const result = formSchema.safeParse(Object.fromEntries(form));
  if (result.success) return { data: result.data };
  const errors: SearchRequestErrors = {};
  for (const { path, message } of result.error.issues) {
    errors[path[0] as keyof SearchRequestInput] ??= message;
  }
  return { errors };
}
