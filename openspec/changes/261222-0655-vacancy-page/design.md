# Design — 261222-0655 Vacancy page and statuses

This file gives the decisions (§1), the shapes of the code (§2), the texts (§3) and the items for later (§4).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                        | Reason                                                                                                                                                                   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| VP1 | The page gives the ID to the Client Component `VacancyDetails`. The query key is `['vacancies', 'detail', id]`. The `h1` is `Vacancy` until the data comes, and then the title of the vacancy. The tab keeps the title `Vacancy`.                               | The invalidation of `['vacancies']` also loads this query again. The demo data exists only in the browser, so the server does not know the title.                        |
| VP2 | The description is plain text. The page shows one `<p>` for each line that is not empty. The HR email is text with no link.                                                                                                                                     | The back app saves plain text (change `261217-1337`), so the page needs no `SafeHtml`. An email of a site is outside data, and a `mailto:` link can carry hidden fields. |
| VP3 | After the data of a `new` vacancy comes, the page calls `setVacancyStatus(id, 'viewed')` one time. An error of this call shows no message.                                                                                                                      | MVP-10. A read must not change data (SEC-01.10), so the change is a separate call. The customer did not start the action, and the next visit does it again.              |
| VP4 | `StatusControl` is a `<select>` with the label `Status` and the values `viewed`, `applied`, `interview`, `rejected` and `not_interested`. A change saves at once. The control is disabled during the save. After an error, it shows the old value and an alert. | One action for one decision, with no button `Save`. The value comes from the query data, so the old value comes back with no extra code.                                 |
| VP5 | NEW hook `useSetStatus()` holds the mutation. It invalidates `['vacancies']` and `['applications']`.                                                                                                                                                            | The page, the card and the applications page (change `261222-0656`) use one rule.                                                                                        |
| VP6 | The button `Not interested` of a card sets the status with no question. A card with the status `not_interested` has no such button.                                                                                                                             | The customer can undo it: the filter `Not interested` shows the vacancy, and its page has the control.                                                                   |
| VP7 | An unknown ID gives an `ApiError` with `RESOURCE_NOT_FOUND`. The page shows an error block with no button `Try again`, and the link `Back to vacancies`.                                                                                                        | The back app gives the same `404` for a vacancy that the customer must not see (SEC-01.2).                                                                               |

## 2. Shapes

```ts
// apps/front/src/features/vacancies/vacancy.ts
export interface VacancyDetailsData extends Vacancy {
  description: string; // plain text
  hrEmail: string | null;
}
/** The statuses that a customer can choose. */
export type ChosenStatus = Exclude<VacancyStatus, 'new'>;

// apps/front/src/features/vacancies/vacancies.api.ts
export function getVacancy(id: number, options?: { signal?: AbortSignal }): Promise<VacancyDetailsData>;
export function setVacancyStatus(id: number, status: ChosenStatus): Promise<void>;

// apps/front/src/features/vacancies/status-control.tsx
export function StatusControl(props: { vacancyId: number; status: VacancyStatus }): React.ReactElement;
```

`getVacancy()` also gives a closed vacancy and a vacancy with the status `not_interested`. `setVacancyStatus()` rejects with the error of VP7 for an unknown ID.

While the status is `new`, the `<select>` shows `Viewed`: the page sets this status at that moment.

```mermaid
stateDiagram-v2
  [*] --> new
  new --> viewed: open the page
  new --> not_interested: button of the card
  viewed --> applied: control
  applied --> interview: control
  interview --> rejected: control
```

The diagram shows the usual order. The control can set each status except `new` at any time.

## 3. Texts

| Case                                 | Text                                                           |
| ------------------------------------ | -------------------------------------------------------------- |
| Before the data                      | Heading `Vacancy`, text `Loading…`                             |
| Company, salary, place, dates, links | As on a card (change `261222-0654`, `design.md` §3)            |
| Heading of the text                  | `Description`                                                  |
| HR contact                           | `HR contact: hr@acme.example`. No line when there is no email. |
| Closed vacancy                       | `This vacancy is closed.`                                      |
| Unknown vacancy                      | `Vacancy 99 not found`                                         |
| Link to the feed                     | `Back to vacancies`                                            |
| Button of a card                     | `Not interested`                                               |

## 4. Not in this change

| Item                                               | Where it goes                            |
| -------------------------------------------------- | ---------------------------------------- |
| Endpoints, tables and owner checks of the statuses | The back change of the statuses (MVP-10) |
| Page of a company, search of people                | After the MVP                            |
| Notes of the customer about an application         | After the MVP                            |
