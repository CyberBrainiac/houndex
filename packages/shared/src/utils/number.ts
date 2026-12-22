// Helpers for numbers (openspec change 261222-0652, PS5).

/** The largest `integer` of PostgreSQL. */
const MAX_ID = 2_147_483_647;

/** Reads a database ID from 1 to 2147483647 from a text of digits, or returns `null` (route parameter, parse int). */
export function parseId(text: string): number | null {
  if (!/^\d{1,10}$/.test(text)) return null;
  const id = Number(text);
  return id >= 1 && id <= MAX_ID ? id : null;
}
