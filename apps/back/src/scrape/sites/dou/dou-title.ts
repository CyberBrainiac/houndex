import { collapseSpaces, parseSalaryText } from '@repo/shared';
import type { SalaryText } from '@repo/shared';

// The parse of the title of a DOU RSS item (openspec change 261217-1343, DO7, design.md §3).
// The title has the form `<position> в <company>, <salary>, <cities>`.

/** The word before the company. The last one is the separator: a position can have `в`. */
const SEPARATOR = ' в ';

/** The part of the title of a vacancy with no office. */
const REMOTE = 'віддалено';

export interface DouTitle {
  readonly position: string;
  readonly companyName: string | null;
  readonly salary: SalaryText | null;
  readonly cities: string[];
  /** `true` when a part is `віддалено`, else `null`. */
  readonly remote: true | null;
}

/** The position, the company, the salary, the cities and the remote mark of an RSS title. */
export function parseDouTitle(title: string): DouTitle {
  const text = collapseSpaces(title).trim();
  const at = text.lastIndexOf(SEPARATOR);
  if (at < 0) {
    return {
      position: text,
      companyName: null,
      salary: null,
      cities: [],
      remote: null,
    };
  }
  const [company = '', ...parts] = text
    .slice(at + SEPARATOR.length)
    .split(',')
    .map((part) => part.trim());
  let salary: SalaryText | null = null;
  let remote: true | null = null;
  const cities: string[] = [];
  for (const part of parts) {
    if (part === '') continue;
    const partSalary = parseSalaryText(part);
    if (partSalary) {
      // The first salary counts: a second one is not a city either.
      salary ??= partSalary;
    } else if (part.toLowerCase() === REMOTE) {
      remote = true;
    } else {
      cities.push(part);
    }
  }
  return {
    position: text.slice(0, at).trim(),
    companyName: company === '' ? null : company,
    salary,
    cities,
    remote,
  };
}
