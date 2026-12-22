# Design — 261222-0653 Search request pages

This file gives the decisions (§1), the shapes of the code (§2), the texts (§3) and the items for later (§4).

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                                                            | Reason                                                                                                                                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SP1  | NEW `src/lib/demo/demo-store.ts` keeps one object with the demo data in a variable of the module. `demoStore()` gives it, and throws when `window` does not exist. A page reload makes a new object from `demo-data.ts`.                                            | On the Next server, all persons share the variables of a module, so one person could see the changes of another. The browser has one person. No storage keeps contacts after a reload (`openspec/project.md` §6 "Saved cache"). |
| SP2  | Each data function of the demo waits `DEMO_DELAY_MS` (300 ms) with `wait(ms, signal)`. It gives a copy (`structuredClone()`) of the data.                                                                                                                           | The person sees the loading state of each page. A component cannot change the store by accident.                                                                                                                                |
| SP3  | A component gets data only from the data functions in `src/features/<feature>/<feature>.api.ts`. The functions have the shape of the later API: a promise, a `signal`, and an `ApiError` for an expected error.                                                     | A back change replaces the body with a call of `api`, for example `api.get('/search-requests', { signal })`. The pages, the query keys and the tests of the components stay.                                                    |
| SP4  | The query keys are `['search-requests']` for the list and `['search-requests', id]` for one item. Each mutation invalidates `['search-requests']` and `['vacancies']`.                                                                                              | The vacancy feed depends on the search requests (change `261222-0654`).                                                                                                                                                         |
| SP5  | The limits are in `search-request.ts`: 2 search requests, 1–10 keywords, 0–20 excluded words, 1–60 characters for each, and a minimum salary of 1–1000000 USD or none.                                                                                              | MVP-07 gives 2 and 10. The column `site_query.keyword` gives 60. The other limits stop a wrong input.                                                                                                                           |
| SP6  | With 2 search requests, the list shows a text in place of the link `Create a search request`. The page `/search-requests/new` shows the same text in place of the form.                                                                                             | A person must not fill a form that the app then refuses.                                                                                                                                                                        |
| SP7  | One component `SearchRequestForm` serves the new page and the edit page. The keywords and the excluded words are text areas with one entry on each line.                                                                                                            | One form has one set of checks. A keyword can have a comma or a space.                                                                                                                                                          |
| SP8  | `parseSearchRequestForm(formData)` checks the form with a `zod` schema and gives `{ data }` or `{ errors }` with one text for each field. It uses `collapseSpaces()` and removes empty lines and repeated entries, with no difference between upper and lower case. | The check is a function with no React, so its tests are short. The back change checks the same data again.                                                                                                                      |
| SP9  | NEW `ConfirmButton({ label, question, confirmLabel, onConfirm, pending })`. The first click shows the question, the confirm button and the button `Keep`.                                                                                                           | `window.confirm()` stops the page and has no style. Later pages use the same component.                                                                                                                                         |
| SP10 | A failed mutation shows `getErrorMessage(error)` in an element with `role="alert"` next to the form or the button. The form keeps its values.                                                                                                                       | `docs/frontend-error-handling.md` §6, rule 2.                                                                                                                                                                                   |
| SP11 | After a save, the component `SearchRequestSaved` replaces the form. It shows `PawTrail`, or the picture `happy-dog-saved` for the first search request of the customer. The message has `role="status"`.                                                            | The template gives these two for a success (`docs/design-system/README.md`). The customer sees that the save worked and chooses the next page.                                                                                  |

## 2. Shapes

```ts
// apps/front/src/features/search-requests/search-request.ts
export interface SearchRequest {
  id: number;
  keywords: string[];
  excludeWords: string[];
  minSalaryUsd: number | null;
}
export type SearchRequestInput = Omit<SearchRequest, 'id'>;
export const MAX_SEARCH_REQUESTS = 2;

export type SearchRequestErrors = Partial<Record<keyof SearchRequestInput, string>>;
export function parseSearchRequestForm(
  form: FormData,
): { data: SearchRequestInput } | { errors: SearchRequestErrors };
```

```ts
// apps/front/src/features/search-requests/search-requests.api.ts
export function listSearchRequests(options?: { signal?: AbortSignal }): Promise<SearchRequest[]>;
export function getSearchRequest(id: number, options?: { signal?: AbortSignal }): Promise<SearchRequest>;
export function createSearchRequest(input: SearchRequestInput): Promise<SearchRequest>;
export function updateSearchRequest(id: number, input: SearchRequestInput): Promise<SearchRequest>;
export function deleteSearchRequest(id: number): Promise<void>;
```

```ts
// apps/front/src/lib/demo/demo-store.ts
export interface DemoStore {
  searchRequests: SearchRequest[]; // the next changes add their data
}
export function demoStore(): DemoStore;
/** For the tests, and for the deletion of the account (change 261222-0657). */
export function resetDemoStore(data?: Partial<DemoStore>): void;

// apps/front/src/lib/demo/demo-error.ts
/** The ApiError that the back app would give, for example 404 RESOURCE_NOT_FOUND. */
export function demoError(code: ErrorCode, message: string): ApiError;
```

`demo-data.ts` starts with 1 search request: the keywords `react` and `next.js`, the excluded word `senior` and no minimum salary.

| Component            | File in `features/search-requests/` | Job                                                                 |
| -------------------- | ----------------------------------- | ------------------------------------------------------------------- |
| `SearchRequestList`  | `search-request-list.tsx`           | The list, the limit, the delete                                     |
| `NewSearchRequest`   | `new-search-request.tsx`            | The limit check, then the form and `createSearchRequest()`          |
| `EditSearchRequest`  | `edit-search-request.tsx`           | Loads one search request, then the form and `updateSearchRequest()` |
| `SearchRequestForm`  | `search-request-form.tsx`           | The fields, the texts of the errors, the button `Save`              |
| `SearchRequestSaved` | `search-request-saved.tsx`          | The success view (SP11)                                             |

## 3. Texts

| Case                          | Text                                                                                                      |
| ----------------------------- | --------------------------------------------------------------------------------------------------------- |
| Loading                       | `Loading…`                                                                                                |
| List item                     | `Keywords: react, next.js`, `Excluded words: senior`, `Minimum salary: 1500 USD`, and `none` for no value |
| No search request             | `You have no search requests. Create one, and Houndex finds the vacancies for it.`                        |
| Limit                         | `You have 2 of 2 search requests. Delete one to create another.`                                          |
| Labels of the form            | `Keywords`, `Excluded words`, `Minimum salary, USD`                                                       |
| Help of `Keywords`            | `Write one keyword on each line, 10 at most. Houndex finds the vacancies with one of them.`               |
| Help of `Excluded words`      | `Write one word on each line. Houndex hides a vacancy with one of them in the title.`                     |
| Help of `Minimum salary, USD` | `Houndex then hides the vacancies with no salary.`                                                        |
| No keyword                    | `Write one keyword or more.`                                                                              |
| Too many keywords             | `Write 10 keywords or fewer.`                                                                             |
| Too many excluded words       | `Write 20 words or fewer.`                                                                                |
| Entry too long                | `Write 60 characters or fewer on each line.`                                                              |
| Wrong salary                  | `Write a whole number from 1 to 1000000, or leave the field empty.`                                       |
| Delete                        | Button `Delete`, question `Delete this search request?`, buttons `Delete` and `Keep`                      |
| Saved                         | `The search request is saved.`, links `Open search requests` and `Open vacancies`                         |

## 4. Not in this change

| Item                                            | Where it goes                                                |
| ----------------------------------------------- | ------------------------------------------------------------ |
| Endpoints, tables and the checks of the owner   | The back change of the search requests (MVP-07, MVP-13)      |
| Filters of each site                            | The same back change: the list of the filters is not decided |
| Profession templates                            | A later change of the new page (MVP-08)                      |
| Toasts                                          | A later change (`docs/frontend-error-handling.md` §7)        |
| Texts under a field that come from the back app | The same back change, with `details.fields`                  |
