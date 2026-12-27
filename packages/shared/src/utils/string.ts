// Helpers for strings (openspec changes 261217-1324 and 261226-1415).

/** Replaces each run of white space with one space. It does not trim. */
export function collapseSpaces(text: string): string {
  return text.replace(/\s+/g, ' ');
}

/**
 * Replaces `&`, `<`, `>`, `"` and `'` with character references. The result is safe as the text
 * of an HTML element and as the value of an attribute in quotes (escape, XSS).
 */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}
