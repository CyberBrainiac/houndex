# SiteHeader

The header of all pages, except the error pages: one round bar with the name, the navigation, the language menu and the account menu.

## When to use

- The layouts of the public pages and the protected pages render it. A page never renders its own header.
- An error page has no header: ErrorScreen and NotFound have the link "Go to the home page".

## What you supply

- `session`: `null` for a person with no session, or the session. The browser gets only the name and the email.

## Anatomy

- Bar: `surface`, `radius-panel-mobile` on each width, 10px padding, `space-6` at the start. It sits `space-4` from the edges of the page and is not wider than 1152px.
- Name: the paw in `accent`, 24px, and "Houndex" in `subtitle`. It links to the home page.
- Navigation: "Vacancies", "Applications", "Search requests". Text `muted`; the active item is `foreground` on `background`.
- LanguageMenu: the globe.
- No session: the regular CtaButton "Sign in". It has the same dark fill as each other "Sign in".
- With a session: the button "Account" on `surface-strong` with a bean badge, and a menu with the name, the email, "Settings" and "Sign out". An admin also has "Scrape status".
- Each control is 44px high, `radius-pill`.

## Widths

| Width           | No session             | With a session                     |
| --------------- | ---------------------- | ---------------------------------- |
| 768px and wider | Name, globe, "Sign in" | Name, navigation, globe, "Account" |
| Below 768px     | Name, globe, "Sign in" | Name, globe, "Menu"                |

"Menu" opens the navigation and the account items inside the bar. Its label is "Close" while they are open.

## Do and don't

- Do open one menu at a time.
- Do close a menu on Escape, on a click outside it and on a click on its link.
- Don't use `role="menu"`: the items are usual links and buttons.
- Don't replace "Menu" with an icon.

The styles are in `components/bundle.css`. The code is not ready: change `261223-1352`.
