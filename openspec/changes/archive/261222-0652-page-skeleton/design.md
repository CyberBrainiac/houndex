# Design — 261222-0652 Page skeleton

This file gives the decisions (§1), the page list (§2), the folders (§3), the page pattern (§4) and the items for later (§5).

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                                                         | Reason                                                                                                                                                                                                                         |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| PS1  | The page list of §2 is the full list of basic pages of the MVP. Each page gets a `page.tsx` now, with its guard, title and heading.                                                                                                                              | All links work from the first day. Each next change fills one page and does not touch the routes.                                                                                                                              |
| PS2  | Two route groups: `(public)` and `(protected)`. A group name is not a part of the URL. Each group has its own `layout.tsx` inside the root layout.                                                                                                               | The two parts have different headers. One root layout keeps the providers and the connection banner, with no full page load between the groups.                                                                                |
| PS3  | NEW Client Component `NavLinks({ label, items })` in `src/components/nav-links.tsx` renders `<nav aria-label>` with a list of links. The active item is the item with the longest `href` that is the path or a parent of the path. It has `aria-current="page"`. | The main navigation and the settings navigation use one component. `/settings` is not active on `/settings/notifications` in the settings navigation. A layout does not know the path, so the component reads `usePathname()`. |
| PS4  | `(protected)/error.tsx` and `(protected)/not-found.tsx` render the files of `src/app/`.                                                                                                                                                                          | Next.js shows them inside the layout of the group, so the navigation stays (`docs/frontend-error-handling.md` §6, rule 7).                                                                                                     |
| PS5  | NEW helper `parseId(text)` in `@repo/shared`. A page with `[id]` calls it after the guard and calls `notFound()` for `null`.                                                                                                                                     | A wrong address gets a real `404` with no request. The limit is the largest `integer` of PostgreSQL.                                                                                                                           |
| PS6  | The root layout sets the title template `%s \| Houndex`. Each page exports `metadata.title`. The layout `(protected)` sets `robots: { index: false, follow: false }`.                                                                                            | One place for the product name.                                                                                                                                                                                                |
| PS7  | The addresses have no language part, for example no `/uk/vacancies`. The language is later a setting of the customer.                                                                                                                                            | One vacancy has one address in the app, in Telegram, in email and for an agent.                                                                                                                                                |
| PS8  | `/privacy` and `/terms` show a placeholder text. The developer writes the legal text before the launch.                                                                                                                                                          | The links and the addresses exist for the sign-in page and for Google. A made-up legal text is a risk.                                                                                                                         |
| PS9  | Each page renders one `<main>` with one `<h1>`. The layouts render no `<main>`.                                                                                                                                                                                  | `ErrorScreen` and `NotFound` have their own `<main>`. A page must not have two.                                                                                                                                                |
| PS10 | The pages use the components and the class lists of change `261222-1403`. The home page shows the picture `happy-dog-hello`. The logic is in components that take data as props.                                                                                 | One look comes from one place. The tests find elements by role and text, not by class, so a later change of the look does not break them.                                                                                      |

## 2. Page list

| Path                      | Access   | Title and first heading | Guard              | Content comes with       |
| ------------------------- | -------- | ----------------------- | ------------------ | ------------------------ |
| `/`                       | public   | (§4.2)                  | –                  | this change              |
| `/sign-in`                | public   | Sign in                 | –                  | change `261222-0651`     |
| `/privacy`                | public   | Privacy policy          | –                  | the developer, at launch |
| `/terms`                  | public   | Terms of use            | –                  | the developer, at launch |
| `/vacancies`              | customer | Vacancies               | `requireSession()` | change `261222-0654`     |
| `/vacancies/[id]`         | customer | Vacancy                 | `requireSession()` | change `261222-0655`     |
| `/applications`           | customer | Applications            | `requireSession()` | change `261222-0656`     |
| `/search-requests`        | customer | Search requests         | `requireSession()` | change `261222-0653`     |
| `/search-requests/new`    | customer | New search request      | `requireSession()` | change `261222-0653`     |
| `/search-requests/[id]`   | customer | Search request          | `requireSession()` | change `261222-0653`     |
| `/settings`               | customer | Account                 | `requireSession()` | change `261222-0657`     |
| `/settings/notifications` | customer | Notifications           | `requireSession()` | change `261222-0657`     |
| `/settings/agent-access`  | customer | Agent access            | `requireSession()` | change `261222-0657`     |
| `/admin/scrape-status`    | admin    | Scrape status           | `requireAdmin()`   | change `261222-0658`     |

The first heading is the `<h1>` of the first render. The heading of `/sign-in` is `Sign in to Houndex` (change `261222-0651`). The page of one vacancy later shows the title of the vacancy.

```mermaid
flowchart LR
  H["/"] --> SI["/sign-in"]
  H --> PR["/privacy"]
  H --> TE["/terms"]
  SI --> V["/vacancies"]
  V --> VD["/vacancies/[id]"]
  V --> AP["/applications"]
  V --> SR["/search-requests"]
  SR --> SN["/search-requests/new"]
  SR --> SE["/search-requests/[id]"]
  V --> ST["/settings"]
  ST --> NO["/settings/notifications"]
  ST --> AG["/settings/agent-access"]
  V -- "role admin" --> AD["/admin/scrape-status"]
```

## 3. Folders

```
apps/front/src/app/
├── layout.tsx              # root: html, Providers, ConnectionBanner
├── error.tsx, not-found.tsx, global-error.tsx
├── (public)/
│   ├── layout.tsx          # header, footer
│   ├── page.tsx            # /
│   ├── sign-in/page.tsx
│   ├── privacy/page.tsx
│   └── terms/page.tsx
└── (protected)/
    ├── layout.tsx          # main navigation, demo notice, SignOutButton
    ├── error.tsx, not-found.tsx
    ├── vacancies/page.tsx, vacancies/[id]/page.tsx
    ├── applications/page.tsx
    ├── search-requests/page.tsx, new/page.tsx, [id]/page.tsx
    ├── settings/layout.tsx # settings navigation
    ├── settings/page.tsx, notifications/page.tsx, agent-access/page.tsx
    └── admin/scrape-status/page.tsx
```

The code of a feature goes to `apps/front/src/features/<feature>/` (types, data functions, components). A `page.tsx` has only the guard, the parameters and one component of the feature.

## 4. Shapes

### 4.1 Page pattern

```tsx
export const metadata: Metadata = { title: 'Vacancy' };

export default async function VacancyPage({ params }: PageProps<'/vacancies/[id]'>) {
  const { id: text } = await params;
  await requireSession(paths.vacancy(text)); // first: the guard (change 261222-0651, PA3)
  const id = parseId(text);
  if (id === null) notFound();
  return (
    <main>
      <h1>Vacancy</h1>
    </main>
  );
}
```

`paths` gets the functions `vacancy(id)` and `searchRequest(id)`. They encode the ID with `encodeURIComponent()`, because the text of the address is outside data.

### 4.2 Texts

| Place                | Text                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Home, heading        | `Find IT vacancies from all sites in one place.`                                                                      |
| Home, text 1         | `Houndex searches Djinni, DOU and Happy Monday two times a day. It joins the duplicates and hides the old vacancies.` |
| Home, text 2         | `Create a search request, read the new vacancies and keep your applications in one list.`                             |
| Home, link           | `Sign in` to `/sign-in`, or `Open vacancies` to `/vacancies` for a person with a session                              |
| `/privacy`, `/terms` | `The text of this page is not ready yet.`                                                                             |
| Public header        | `Houndex` to `/`, then `Sign in` or `Open vacancies`, as on the home page                                             |
| Public footer        | `Privacy policy` to `/privacy`, `Terms of use` to `/terms`                                                            |
| Demo notice          | `Demo mode: the vacancies are not real, and a page reload deletes your changes.`                                      |

### 4.3 Navigation items

| Navigation (`label`) | Items                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------- |
| `Main`               | `Vacancies`, `Applications`, `Search requests`, `Settings`, and for an admin `Scrape status` |
| `Settings`           | `Account`, `Notifications`, `Agent access`                                                   |

The layout reads `getSession()` for the item of the admin only. This is not a guard: each page has its own guard.

## 5. Not in this change

| Item                                              | Where it goes                                                                                          |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Mobile menu with an open button                   | A later change, when the navigation has more links. The links wrap to a second line on a small screen. |
| Ukrainian and Russian texts, the language setting | A change of the translations (MVP-06)                                                                  |
| Profession templates                              | A change of `/search-requests/new` (MVP-08)                                                            |
| The page that ends the email digest from a link   | The change of the email digest (MVP-11)                                                                |
| The metrics report of the developer               | The change of the metrics (MVP-15), as `/admin/metrics`                                                |
