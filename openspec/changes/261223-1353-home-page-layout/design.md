# Design — 261223-1353 Home page layout

## 1. Decisions

| ID   | Decision                                                                                                                                                 | Reason                                                                                                                  |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| HL1  | The page has the parts of §2 in this order. `home-content.ts` holds the texts.                                                                           | The value comes first, then the proof, then the trust. One file makes a later translation simple (MVP-06).              |
| HL2  | The card shows field names in square brackets, for example `[Vacancy title]`, and a line that tells that it is a template. It has no link and no button. | An invented vacancy can look real. A person must not try to open it.                                                    |
| HL3  | The part `Not one more aggregator.` tells only the benefits of Houndex. It compares Houndex with no other product.                                       | A claim about another product must have a proof, and it gets old.                                                       |
| HL4  | `Carousel` is a Client Component with no library. It moves by one card after a click or a swipe, in a loop. It never moves by itself.                    | The behavior is small. A card that moves by itself is hard to read.                                                     |
| HL5  | `See how it works` is a link to `#how-it-works` on the same page.                                                                                        | It needs no script.                                                                                                     |
| HL6  | The page is a Server Component with no data request. It reads only the session for the main action.                                                      | The page opens fast, also when the back app does not run.                                                               |
| HL7  | The component gives each card a slot number. CSS decides how many slots show on each width (§3).                                                         | The server and the browser render the same HTML. No script measures the screen.                                         |
| HL8  | The tracker shows a template of the application list. Each row tells who updated the status: the person or the agent.                                    | The customer sees what the agent does, and that they keep the control.                                                  |
| HL9  | The arrows are `LuChevronLeft` and `LuChevronRight` of `react-icons`, version `^5.7.0`.                                                                  | One icon package for the app. The language menu needs it later too. Next.js bundles only the icons that a file imports. |
| HL10 | The last part is centered: the dog, the title, the text and the main action.                                                                             | It has one message and one action.                                                                                      |

## 2. Parts and texts

Section B of the canvas "Houndex header and main page" holds the full texts. It has a picture for a desktop (1280px), a tablet (834px) and a phone (390px).

| #   | Heading                         | Content                                                                                                                             |
| --- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `A good nose for IT vacancies.` | The dog, the introduction, the main action, `See how it works`                                                                      |
| 2   | `Many vacancies, one list.`     | The template of the vacancy card                                                                                                    |
| 3   | `How it works`                  | 3 steps: create a search request, get only new vacancies, keep your applications                                                    |
| 4   | `Not one more aggregator.`      | The carousel with the benefits of §4                                                                                                |
| 5   | `A tracker that fills itself.`  | The tracker: a company answers, the agent finds the application, the agent updates the status. The template of the application list |
| 6   | `Works with your AI agent.`     | The MCP server for Claude or another agent that supports MCP, and an example of a chat                                              |
| 7   | `Your data stays yours.`        | No CV on the server, no data for recruiters, agent access that the person controls, the link `Read the code`                        |
| 8   | `Houndex is free.`              | The main action again, centered                                                                                                     |

## 3. Carousel

| Width            | Whole cards | Cut cards | Total |
| ---------------- | ----------- | --------- | ----- |
| 1024px and wider | 3           | 2         | 5     |
| 768px to 1023px  | 2           | 2         | 4     |
| Below 768px      | 1           | 2         | 3     |

- Slot `0` is the cut card on the left. The next slots are the whole cards, and the slot after them is the cut card on the right.
- The other cards have `visibility: hidden`, so a screen reader does not read them.
- A card moves in 400 ms. With `prefers-reduced-motion: reduce`, it changes with no motion.
- A text for screen readers tells the first whole card, for example `Benefit 2 of 7`. The paw prints between the arrows are decoration.

```tsx
// apps/front/src/components/carousel.tsx
export function Carousel(props: {
  label: string; // the name of the list, for example "Benefits of Houndex"
  itemName: string; // the word in the labels of the arrows, for example "benefit"
  items: readonly { title: string; text: string }[]; // 7 or more
}): ReactElement;
```

## 4. Benefits

| Title                     | Text                                                                               |
| ------------------------- | ---------------------------------------------------------------------------------- |
| `Direct source links`     | Each link opens the vacancy on its own site, with no other sites on the way.       |
| `Highly customizable`     | Choose the sources of your notifications, their frequency and even the exact time. |
| `Automatic deduplication` | The same vacancy from different sites becomes one card with all its links.         |
| `Targeted notifications`  | A message has only the new vacancies that fit your search requests.                |
| `Freshness control`       | A vacancy with no update for 2 weeks leaves your feed.                             |
| `Unbiased ranking`        | The newest vacancies come first. No company can pay for a higher place.            |
| `Application tracking`    | Every application keeps its status, from applied to offer.                         |

## 5. Open points for the review

The page tells about functions that the app does not have yet. They must work before the first public release.

| Function on the page                                                   | Today                                                                                                      |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| The agent updates the status of an application                         | The MVP document gives the agent read access only. This function needs a separate write permission.        |
| The person chooses the sources and the exact time of the notifications | The settings have the channel and the frequency: 1 or 2 times a day. The checks run at 10:00 and at 18:00. |
| The MCP server, the Telegram messages and the sign-in                  | The plan has them. The code does not.                                                                      |

## 6. Not in this change

| Item                               | Where it goes                                            |
| ---------------------------------- | -------------------------------------------------------- |
| The functions of §5                | Their own changes. This change writes only the page.     |
| The texts in Ukrainian and Russian | The change with the translations (MVP-06)                |
| A counter of real vacancies        | A later change, after the feed API works (`261223-0917`) |
