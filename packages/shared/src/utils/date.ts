// Helpers for dates and time (openspec change 261217-1344, DJ6).

/** `YYYY-MM-DDTHH:mm:ss` with optional fractions of a second and no offset. */
const LOCAL_TIME =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?$/;

let kyivFormat: Intl.DateTimeFormat | undefined;

/** The offset of Kyiv from UTC at the instant, in ms: 2 or 3 hours. */
function kyivOffsetMs(instant: number): number {
  kyivFormat ??= new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Kyiv',
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  });
  const parts: Record<string, number> = {};
  for (const part of kyivFormat.formatToParts(new Date(instant))) {
    parts[part.type] = Number(part.value);
  }
  const local = Date.UTC(
    parts.year ?? 0,
    (parts.month ?? 1) - 1,
    parts.day ?? 1,
    parts.hour ?? 0,
    parts.minute ?? 0,
    parts.second ?? 0,
  );
  // The format has no milliseconds.
  const wholeSecond = instant - (((instant % 1000) + 1000) % 1000);
  return local - wholeSecond;
}

/**
 * Reads a date and time with no offset as the local time of `Europe/Kyiv`, or returns `null`
 * (time zone, local time to UTC).
 */
export function parseKyivDateTime(text: string): Date | null {
  const match = LOCAL_TIME.exec(text);
  if (!match) return null;
  const [year, month, day, hour, minute, second] = match
    .slice(1, 7)
    .map(Number) as [number, number, number, number, number, number];
  const ms = Number((match[7] ?? '').padEnd(3, '0').slice(0, 3));
  const asUtc = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  const check = new Date(asUtc);
  // Date.UTC moves a wrong day or hour to the next month or day: such a text is not a date.
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    check.getUTCHours() !== hour ||
    check.getUTCMinutes() !== minute ||
    check.getUTCSeconds() !== second
  ) {
    return null;
  }
  // The offset at the first guess can be wrong next to a change of the offset: check it again.
  const guess = asUtc - kyivOffsetMs(asUtc);
  return new Date(asUtc - kyivOffsetMs(guess));
}
