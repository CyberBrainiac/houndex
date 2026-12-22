# CtaButton

The call to action: the primary button with a paw print before its label, and an optional paw animation.

## When to use

- For the one main action of a block or a screen, for example "Try again". Use one CTA in a view.
- A secondary action is a text link ("Go to the home page"), not a second CTA.

## What you supply

- The label: a short imperative with no period.
- `size`: `regular` (`body`, 18px paw) or `compact` (`small`, 16px paw, inside blocks).
- `paw`: `bean` (default), `scribble`, `inkblot`, `extra-toe`, or none. The files are in `assets/Paws/`.
- `animation`: `press` (default), `scratch`, `stamp`, `twitch`, or none.
- `onClick`, and the other attributes of a `<button>`.

## Anatomy

- `<button class="hx-cta">`, plus `hx-cta--compact` for the compact size and `hx-cta--<animation>` for an animation.
- First child: the paw, an inline `<svg class="hx-paw" aria-hidden="true">` drawn in `currentColor`, tilted −14°. Then the label.
- Fill `action`, label and paw `on-action`, hover `action-hover`, `radius-md`.
- Regular: padding `space-2` by `space-4`, gap `space-2`. Compact: padding `space-1.5` by `space-3`, gap `space-1.5`.
- Focus: a 2px `focus-ring` with a 2px gap, on `:focus-visible`.

## Animations

- `press` imitates a click: the paw shrinks to 68% in 70 ms, then grows back in 350 ms. Add `is-pressed` on each click and remove it on `animationend`. To replay it on a fast second click, remove the class, read `offsetWidth`, and add it again.
- `scratch`, `stamp` and `twitch` play on hover and keyboard focus. The timings are in the system README, under "States and motion".
- Under `prefers-reduced-motion: reduce`, no animation plays. The CTA still works.

## Do and don't

- Do put `press` on every CTA. Use at most one of the other three animations, on one CTA in a view.
- Do keep the label: a paw alone is not a button.
- Don't move the label or the button. Only the paw moves.
- Don't recolor the paw: it is always `on-action`.

The styles are in `components/bundle.css`. The code has no CtaButton yet: it is part of the design template.
