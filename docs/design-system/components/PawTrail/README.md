# PawTrail

The success animation: five paw prints stamp down one after another, each smaller and farther away, as if the Houndex dog walks off to look for vacancies.

## When to use

- After a save that succeeds, for example when the customer creates a search request. Put it above a short message: "The search request is saved."
- Play it one time for each success. Never loop it, and never use it for a page load.
- Not for an error: an error uses ErrorBlock or ErrorScreen.

## What you supply

- `play`: set it when the save succeeds. The trail then plays one time and the prints stay.
- The message, in an element with `role="status"` next to the trail.

## Anatomy

- `<div class="hx-trail is-playing" aria-hidden="true">`, 260×140, color `paw-trail`.
- Five `<svg class="hx-trail__step">` bean prints, each with its own position, size, rotation and `--i` (0–4) in a `style` attribute.
- The prints walk up and to the right, left and right foot in turn. Sizes 34, 29, 24.5, 21, 18 px: each one is 85% of the one before.
- Toes point in the walking direction: 61° for a left print, 73° for a right print.

## Animation

- Before its delay, a print is not there. At 200 ms the first print stamps down; each next one follows 300 ms later.
- Each print uses the `stamp` keyframes: it drops from 180% and fades in, squashes to 86%, then settles at 100% (440 ms). The whole trail takes about 1.8 s.
- To replay it, remove `is-playing`, read `offsetWidth`, and add it again.
- Under `prefers-reduced-motion: reduce`, the five prints show at once, with no motion.

## Do and don't

- Do keep the message short and in the system voice.
- Don't put the trail on a CTA, a banner or a block of data.
- Don't recolor the prints: they are always `paw-trail`.

The styles are in `components/bundle.css`. The code has no PawTrail yet: it is part of the design template.
