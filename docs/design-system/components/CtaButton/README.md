# CtaButton

The call to action: the primary button with a paw print before its label, and the optional paw animation `press`.

## When to use

- For the one main action of a block or a screen, for example "Try again". Use one CTA in a block or a screen. The header can repeat the CTA of the home page ("Sign in"), with the same look.
- A secondary action is a text link ("Go to the home page"), not a second CTA.

## What you supply

- The label: a short imperative with no period.
- `size`: `large` (`lead`, 22px paw, on the home page), `regular` (`body`, 18px paw, on screens, in forms and in the header) or `compact` (`small`, 16px paw, inside blocks).
- `paw`: the bean paw print (default, `assets/Paws/paw-bean.svg`), or none.
- `animation`: `press` (default) or none.
- `onClick`, and the other attributes of a `<button>`.

## Anatomy

- `<button class="hx-cta">`, plus `hx-cta--large` or `hx-cta--compact` for the size and `hx-cta--press` for the animation.
- First child: the paw, an inline `<svg class="hx-paw" aria-hidden="true">` drawn in `currentColor`, tilted −14°. Then the label.
- Fill `action`, label and paw `on-action`, hover `action-hover`, `radius-pill`. "Sign in" always has this fill: never a lighter one.
- Large: 56px high, side padding `space-7`. Regular: 44px high, side padding `space-5`, gap `space-2`. Compact: 32px high, padding `space-1.5` by `space-3`, gap `space-1.5`.
- Focus: a 2px `focus-ring` with a 2px gap, on `:focus-visible`.

## Animation

- `press` imitates a click: the paw shrinks to 68% in 70 ms, then grows back in 350 ms. Add `is-pressed` on each click and remove it on `animationend`. To replay it on a fast second click, remove the class, read `offsetWidth`, and add it again.
- Under `prefers-reduced-motion: reduce`, the paw does not move. The CTA still works.

## Do and don't

- Do put `press` on every CTA.
- Do keep the label: a paw alone is not a button.
- Don't move the label or the button. Only the paw moves.
- Don't recolor the paw: it is always `on-action`.

The styles are in `components/bundle.css`. The code is in `apps/front/src/components/cta-button.tsx`. It also has `CtaLink`: the same look for a link, when the main action opens another page.
