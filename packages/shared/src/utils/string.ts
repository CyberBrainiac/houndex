// Helpers for strings (openspec change 261217-1324).

/** Replaces each run of white space with one space. It does not trim. */
export function collapseSpaces(text: string): string {
  return text.replace(/\s+/g, ' ');
}
