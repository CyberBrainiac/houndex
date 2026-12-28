// The keyword match of a feed site (openspec change 261217-1337, VI10).

/** The characters with a meaning in a PostgreSQL regular expression. */
const SPECIAL = /[\\^$.|?*+()[\]{}]/g;

/**
 * The PostgreSQL regular expression of the keyword as a whole word: no letter, digit or `_`
 * just before it and just after it. The special characters of the keyword are plain text.
 * The query sends the pattern as a parameter (SEC-03.1).
 */
export function keywordPattern(keyword: string): string {
  const escaped = keyword.toLowerCase().replace(SPECIAL, '\\$&');
  return `(^|[^[:alnum:]_])${escaped}($|[^[:alnum:]_])`;
}
