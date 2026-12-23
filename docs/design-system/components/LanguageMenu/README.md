# LanguageMenu

The language dropdown of the header: a round button with a globe, and a menu with the three languages.

## When to use

- In SiteHeader only, before "Sign in" or "Account". On a phone it stays in the bar, not in "Menu".

## What you supply

- `current`: the language of the page, `uk`, `ru` or `en`.

## Anatomy

- Button: `hx-icon-button`, 44px, the icon `LuGlobe` of React Icons at 22px. The label for screen readers is "Language: English". The fill is `surface-strong` on hover and while the menu is open.
- Menu: `hx-menu`, 184px, `surface`, 1px `line`, `radius-card`, aligned to the end of the button.
- Items: "Українська", "Русский", "English", in this order. Each one is a link with its own `lang`. The current one has `aria-current="true"` and `surface-strong`.

## Do and don't

- Do write each language in its own language.
- Don't use flags: a flag is a country, not a language.
- Don't show the menu before the app has the translations.

The styles are in `components/bundle.css`. The code is not ready: it comes with the translations.
