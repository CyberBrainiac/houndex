# Design — 261223-1353 Home page layout

## 1. Decisions

| ID  | Decision                                                                                                                                                 | Reason                                                                                                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| HL1 | The page has the parts of §2 in this order. `home-content.ts` holds the texts.                                                                           | The value comes first, then the proof, then the trust. One file makes a later translation simple (MVP-06). |
| HL2 | The card shows field names in square brackets, for example `[Vacancy title]`, and a line that tells that it is a template. It has no link and no button. | An invented vacancy can look real. A person must not try to open it.                                       |
| HL3 | The comparison names no other product. It tells "a usual aggregator".                                                                                    | A claim about a named product must have a proof, and it gets old.                                          |
| HL4 | The comparison is one `table` for all widths. Below 768px, CSS puts the cells of a row one below the other, and the ARIA roles stay.                     | One source of text. A table with 3 columns does not fit on a phone.                                        |
| HL5 | `See how it works` is a link to `#how-it-works` on the same page.                                                                                        | It needs no script.                                                                                        |
| HL6 | The page is a Server Component with no data request. It reads only the session for the main action.                                                      | The page opens fast, also when the back app does not run.                                                  |

## 2. Parts and texts

The canvas "Houndex header and main page" holds the full texts and the pictures for a desktop (1280px), a tablet (834px) and a phone (390px).

| #   | Heading                         | Content                                                                                       |
| --- | ------------------------------- | --------------------------------------------------------------------------------------------- |
| 1   | `A good nose for IT vacancies.` | The dog, the introduction, the main action, `See how it works`                                |
| 2   | `Many vacancies, one list.`     | The template of the vacancy card                                                              |
| 3   | `How it works`                  | 3 steps: create a search request, get only new vacancies, keep your applications              |
| 4   | `Not one more aggregator.`      | The comparison: links, duplicates, old vacancies, messages, order, after the search           |
| 5   | `Works with your AI agent.`     | The MCP server for Claude or another agent that supports MCP, and an example of a chat        |
| 6   | `Your data stays yours.`        | No CV on the server, no data for recruiters, read-only agent access, the link `Read the code` |
| 7   | `Houndex is free.`              | The main action again                                                                         |

## 3. Open points for the review

1. The canvas has two looks: A "Quiet" and B "Warm coat". The parts and the texts are the same in both.
2. The page tells about the MCP server, the Telegram messages and the sign-in. The app does not have them yet. They must work before the first public release.

## 4. Not in this change

| Item                               | Where it goes                                            |
| ---------------------------------- | -------------------------------------------------------- |
| The texts in Ukrainian and Russian | The change with the translations (MVP-06)                |
| A counter of real vacancies        | A later change, after the feed API works (`261223-0917`) |
