# Design — 261223-1352 Site header

## 1. Decisions

| ID  | Decision                                                                                                                                                                  | Reason                                                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| SH1 | `SiteHeader` is one Server Component. The layouts `(public)` and `(protected)` render it with the session.                                                                | A person with a session can open the public pages. The header must not change between them.                                          |
| SH2 | `Settings` and `Sign out` move from the header into the account menu. The person opens them rarely.                                                                       | The navigation keeps only the 3 pages of daily work.                                                                                 |
| SH3 | `Scrape status` is in the account menu, and only an admin sees it. The server decides it from the roles. The page keeps its own guard.                                    | It is not a page of daily work. A hidden link gives no protection (SEC-01.4).                                                        |
| SH4 | Below 768px, the button `Menu` replaces the navigation and the account menu. One panel holds all their items. The label of the button is `Close` while the panel is open. | Three links and two buttons do not fit in one line on a phone. A word is clearer than an icon, and the design template has no icons. |
| SH5 | `HeaderMenu` is one Client Component for both menus: a button with `aria-expanded` and a panel with usual links and buttons. It does not use `role="menu"`.               | The role `menu` needs arrow keys and changes how a screen reader reads links. A list of links does not need it.                      |
| SH6 | The change deletes `(protected)/error.tsx` and `(protected)/not-found.tsx`. The files of `src/app/` catch the errors above the layout.                                    | The header must not show on an error page. The error screens have the link `Go to the home page`, so the person has a way out.       |
| SH7 | `SOURCE_CODE_URL` in `routes.ts` holds the address of the repository. The link opens in the same tab.                                                                     | The footer and the home page use the same address.                                                                                   |
| SH8 | `HeaderMenu` gets only the name and the email of the session.                                                                                                             | A Client Component gets only the fields that it shows (SEC-02.5).                                                                    |

## 2. Layout

The canvas "Houndex header and main page" holds the pictures for a desktop (1280px), a tablet (834px) and a phone (390px).

| Width           | No session           | With a session                       |
| --------------- | -------------------- | ------------------------------------ |
| 768px and wider | `Houndex`, `Sign in` | `Houndex`, the navigation, `Account` |
| Below 768px     | `Houndex`, `Sign in` | `Houndex`, `Menu`                    |

Each link and each button of the header is 44px high or higher.

## 3. Shapes

```tsx
// apps/front/src/components/site-header.tsx
export function SiteHeader(props: { session: Session | null }): ReactElement;

// apps/front/src/components/header-menu.tsx
export function HeaderMenu(props: {
  label: string; // the closed button, for example "Account"
  openLabel?: string; // the open button, for example "Close"
  children: ReactNode; // the panel
}): ReactElement;
```

## 4. Open point for the review

The canvas has two looks for this header: A "Quiet" and B "Warm coat". The behavior of this change is the same in both.
With look B, this change also adds the colors, the corner sizes and the title sizes of the canvas to `docs/design-system/` and `globals.css`.

## 5. Not in this change

| Item                                | Where it goes                                                                       |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| The language switch `UA RU EN`      | The change with the translations (MVP-06). A switch with one language does nothing. |
| A picture or a letter of the person | No plan. The session has no picture.                                                |
