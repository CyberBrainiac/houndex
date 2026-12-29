import { parseSalaryText } from '@repo/shared';
import type { SalaryText } from '@repo/shared';
import { htmlToText } from '../../../common/html.js';

// The parse of the title of a DOU RSS item (openspec change 261217-1343, DO7, design.md §3).
// The title has the form `<position> в <company>, <salary>, <cities>`. The RSS gives it as escaped
// HTML text, for example `R&amp;D` or `до&nbsp;$5500`.

/** The word before the company. A position and a company name can also have `в`. */
const SEPARATOR = ' в ';

/** A text that starts with a lowercase letter: it goes on a name, it does not start one. */
const LOWERCASE_START = /^\p{Ll}/u;

/** The part of the title of a vacancy with no office. */
const REMOTE = 'віддалено';

/** The part of the title of a vacancy in another country. */
const ABROAD = 'за кордоном';

/** The country is not a city, and it is not a part of the company name. */
const COUNTRIES = new Set(['україна', 'ukraine']);

/**
 * A name in Ukrainian: an uppercase Cyrillic letter first, no digit and no Latin letter. DOU
 * writes each city so, also `Варшава (Польща)` (openspec change 261229-1511, TC2).
 */
const PLACE_NAME = /^(?=\p{Script=Cyrillic})\p{Lu}[^\p{Nd}\p{Script=Latin}]*$/u;

function isPlace(part: string): boolean {
  return part.toLowerCase() === ABROAD || PLACE_NAME.test(part);
}

/**
 * The index of the separator: the last ` в ` that is not before a lowercase letter, else the
 * last ` в `, else -1. `Менеджер в команду в Acme` gives the second one; `Розробник в Державний
 * центр управління в надзвичайних ситуаціях` gives the first one.
 */
function separatorAt(text: string): number {
  const last = text.lastIndexOf(SEPARATOR);
  for (let at = last; at > 0; at = text.lastIndexOf(SEPARATOR, at - 1)) {
    if (!LOWERCASE_START.test(text.slice(at + SEPARATOR.length))) return at;
  }
  return last;
}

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
  // Decodes the entities; a no-break space becomes a space.
  const text = htmlToText(title);
  const at = separatorAt(text);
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
  /** The company and the parts of its name that have a comma before them (TC3). */
  const companyParts = [company];
  /** A place, a salary or the remote mark comes after the company name. */
  let companyEnded = false;
  for (const part of parts) {
    if (part === '' || COUNTRIES.has(part.toLowerCase())) continue;
    const partSalary = parseSalaryText(part);
    if (partSalary) {
      // The first salary counts: a second one is not a city either.
      salary ??= partSalary;
    } else if (part.toLowerCase() === REMOTE) {
      remote = true;
    } else if (isPlace(part)) {
      cities.push(part);
    } else {
      // After the company name, an unknown part has no meaning for the draft.
      if (!companyEnded) companyParts.push(part);
      continue;
    }
    companyEnded = true;
  }
  return {
    position: text.slice(0, at).trim(),
    companyName: company === '' ? null : companyParts.join(', '),
    salary,
    cities,
    remote,
  };
}
