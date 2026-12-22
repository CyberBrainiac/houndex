# Design system

This folder is the repository copy of the [Houndex design system](https://claude.ai/artifact/BVLksqvHL4Vv4uTp29HC8Q) artifact: the design template of the front app. The artifact shows the tokens, the assets and the component previews in a browser; it is private until its owner shares it.

| File                                  | Content                                                                                                                                            |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `README.md`                           | The usage rules: voice, color, type, spacing, shape, states, motion, illustration, icons, and the differences from the code.                       |
| `tokens.json`                         | The tokens: colors in the light and dark theme, type, spacing, radius.                                                                             |
| `tokens.css`                          | The tokens as CSS custom properties, made from `tokens.json` by the artifact page. Do not edit it by hand.                                         |
| `components/bundle.css`               | The shared component styles: CtaButton, the paw and its animations, the link, the focus ring, the illustration.                                    |
| `components/<Component>/README.md`    | When to use the component, what you supply, its anatomy with tokens.                                                                               |
| `components/<Component>/preview.html` | The markup of the component. Open it in a browser: it links `tokens.css` and `bundle.css`. Add `data-theme="dark"` to `<html>` for the dark theme. |
| `components/index.d.ts`               | The props of the components.                                                                                                                       |
| `assets/Paws/`                        | The four paw prints (SVG).                                                                                                                         |
| `assets/Illustrations/`               | The sad dog pictures (WebP).                                                                                                                       |

When the template changes, update the artifact and this folder in the same step. When the code takes over a part of the template, remove its row from "Differences from the code".

Houndex is a job search tool. It keeps people informed about new vacancies on job aggregator platforms, saves company information and HR contacts, and helps to find people on LinkedIn. The interface is quiet and neutral: a white or near-black page, zinc grays, one amber signal for app-wide states, and the Geist family. The Houndex dog brings the warmth: a crude ink drawing of a sad, kind dog on the error screens, and a paw print on every call to action.

This system is the design template of the front app. Where it differs from the code today, build to the template; the list is under "Differences from the code".

## Content fundamentals

UI text follows the same controlled English as the specs (ASD-STE100 style).

- Write short sentences in the active voice and the present tense. One idea in each sentence.
- Use sentence case. A title or a message is a full sentence and ends with a period: "Something went wrong.", "This page does not exist."
- A button or link label is a short imperative with no period: "Try again", "Go to the home page".
- Tell the customer what they can do, not what broke: "Cannot reach the server. Try again later."
- Speak to the customer as "you". The app never says "I" or "we".
- No emoji, no exclamation marks, no jargon.
- Never show an error code, a stack or the message of a bug as the main text. A bug shows "Sorry, something bad happened. Try again."
- Keep one term for one meaning, as in the glossary: "vacancy", "company", "HR contact"; "customer" in specs and docs.

The real texts of the screens, the block and the banner are in [`frontend-error-handling.md`](../frontend-error-handling.md) §5.3.

## Visual foundations

### Color

- Paint the page `background` and the text `foreground`. Both switch with the operating system (`prefers-color-scheme: dark`). There is no theme toggle.
- Neutral first. Use the semantic tokens, not the palette: `action` with `on-action` for the CTA, `action-hover` on hover, `border` for a container edge, `muted` for secondary text, `focus-ring` for keyboard focus.
- Amber means a state of the whole app: `warning-surface` with `on-warning-surface`, in ConnectionBanner only. Never use amber for decoration.
- There is no red. An error is a neutral block or screen with plain text, a sad dog and a way out.
- The `dog-*` colors are for illustrations only. Never use them for UI text, fills or borders.
- In Tailwind, write these class pairs: `action` `bg-zinc-900 dark:bg-zinc-100`; `action-hover` `hover:bg-zinc-700 dark:hover:bg-zinc-300`; `on-action` `text-white dark:text-black`; `border` `border-zinc-500`; `muted` `text-zinc-500 dark:text-zinc-400`; `focus-ring` `outline-foreground`.
- Every pair passes in both themes: text 4.5:1 or more, the border and the focus ring 3:1 or more. The figures are in each token's note.

### Type

- Set all text in Geist (`--font-sans`) and code in Geist Mono (`--font-mono`). Put `font-sans` on `<body>`, so no text falls back to Arial.
- Three styles: `heading` for the title of a full-page screen, `body` for default text and the regular CTA, `small` for the banner, the compact CTA and the Error ID.
- Weight 600 is for `heading` only. CTAs and links stay at 400.

### Spacing and layout

- Spacing is the Tailwind 4 scale (multiples of 0.25rem, 4px). The steps in use are `space-1.5`, `space-2`, `space-3`, `space-4`, `space-6`, `space-8`.
- A full-page screen is a centered column that fills the free height (`flex-1`): the dog picture first, then the title, the actions and the notes; `space-8` padding, `space-6` between them, text centered, actions in a wrapping row with `space-4` gaps.
- A banner spans the full width above the page content, `space-2` by `space-4` padding, text centered.
- A block sits where its data would be, at the full width of its container, content aligned to the start, `space-4` padding and `space-3` gaps.

### Shape, borders, shadows

- One radius: `radius-md` (6px) for CTAs and blocks. Nothing in the UI is fully round.
- Edges are 1px solid `border`. No shadows and no gradients in the UI. Grain and wobble belong to the illustrations only.

### States and motion

- Hover: the CTA changes its fill to `action-hover`. A link stays underlined.
- Focus: a 2px solid `focus-ring` with a 2px gap (`outline-offset`) on every CTA and link, on `:focus-visible`. Never remove an outline.
- Motion: only the paw of a CTA moves, and only with the four animations below. All of them stop under `prefers-reduced-motion: reduce`.

| Animation | Class on the CTA  | Starts on                                            | Timing                                                                               | Idea                                    |
| --------- | ----------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------- |
| press     | `hx-cta--press`   | click: add `is-pressed`, remove it on `animationend` | 420 ms: shrinks to 68% in the first 70 ms (ease-in), grows back in 350 ms (ease-out) | A finger presses the paw                |
| scratch   | `hx-cta--scratch` | hover, keyboard focus                                | 560 ms ease-in-out, rotates between −34° and +6°                                     | The dog scratches at the door           |
| stamp     | `hx-cta--stamp`   | hover, keyboard focus                                | 440 ms: drops from 180% and fades in, squashes to 86%, settles at 100%               | The paw leaves a print                  |
| twitch    | `hx-cta--twitch`  | hover, keyboard focus                                | 400 ms in five held frames (`steps`)                                                 | A nervous cartoon jitter, drawn on twos |

- Put `press` on every CTA. Use at most one of the other three, on one CTA in a view.

### Patterns

- CTA: the CtaButton component. One CTA in a block or screen, with a paw print before its label.
- Text link: the secondary action. It inherits the text color, underlined, 4px under the text (`underline underline-offset-4`), with the focus ring.
- Outside HTML (a vacancy description) renders only through `SafeHtml`, which sanitizes it. Never use `dangerouslySetInnerHTML` in another file.

### Where a message goes

Choose the place of a message (inline message, error block, banner, toast, dialog, error screen) with [`frontend-error-handling.md`](../frontend-error-handling.md) §5.1. ErrorBlock, ConnectionBanner, ErrorScreen and NotFound are the patterns that are built.

## Illustration: the Houndex dog

The style ideas come from Mewgenics (Edmund McMillen and Tyler Glaiel, 2026), told for dogs: a thick-lined, crude ink cartoon, cute with one odd detail, flat color and film grain. Do not copy its characters.

- Line: one ink, `dog-ink`, 4–6px at 480×360, wobbly (an SVG displacement filter), round joins. No thin lines.
- Shape: a big rounded head (about half the height), a small sitting body, long droopy ears, stubby legs.
- Face: ink-blob eyes of two sizes with one dot highlight each, heavy sad brows, a blob nose, a short frown.
- One odd detail for each dog, kind and never gross: a plaster cross, an ear inside out, a tear. No blood, no wounds, no extra heads.
- Color: flat `dog-*` fills with no gradients, and a light grain over the backdrop.
- Backdrop: a `dog-paper` blob behind the dog, so the picture reads on a light and a dark page. The picture is transparent outside the blob.
- Story: the dog acts out the screen. It is hurt for an error and lost for a page that does not exist.
- Files: `.webp`, 480×360 (2x), shown at 240×180 (`hx-illustration`). Give it `alt=""`: the heading carries the message.

| File                                          | Screen      | Detail                                                         |
| --------------------------------------------- | ----------- | -------------------------------------------------------------- |
| `assets/Illustrations/sad-dog-error.webp`     | ErrorScreen | A plaster cross on the head, a tear                            |
| `assets/Illustrations/sad-dog-not-found.webp` | NotFound    | A head tilt, an ear inside out, a question mark, an empty hole |

## Iconography

- Paw prints are the one icon family, for CTAs. There are four variants in `assets/Paws/`: `paw-bean` (the default), `paw-scribble`, `paw-inkblot`, `paw-extra-toe`.
- Inline the SVG in the button and draw it in `currentColor` (`fill`; `stroke` for `paw-scribble`), so the paw takes `on-action`. The files use `dog-ink`, because an `<img>` cannot inherit a color.
- The paw is 18px in a regular CTA and 16px in a compact one, tilted −14°, with `aria-hidden="true"`: the label carries the meaning.
- There is no other icon and no logo yet. Set the name "Houndex" in Geist. The SVG files in `apps/front/public/` and `favicon.ico` come from the create-next-app template; do not use them. No emoji in the UI.

## Differences from the code

The code in `apps/front` does not have these yet. Build new UI to the template.

| Template                                                       | Code today                                                |
| -------------------------------------------------------------- | --------------------------------------------------------- |
| `<body>` in Geist (`font-sans`)                                | `globals.css` sets Arial on `body`                        |
| `action-hover` is zinc-300 in dark                             | No dark hover class: zinc-700 under a black label (2.0:1) |
| `border` is zinc-500 (4.8:1, 4.1:1)                            | `border-zinc-300 dark:border-zinc-700` (1.5:1, 1.9:1)     |
| `focus-ring` on CTAs and links                                 | The browser default outline                               |
| CtaButton with a paw and `press` in ErrorBlock and ErrorScreen | A plain button                                            |
| A dog picture on ErrorScreen and NotFound                      | No picture                                                |

## Not synced

- `apps/front/src/app/page.tsx` is still the create-next-app template. Its classes (`rounded-full` buttons, `text-3xl`, `text-lg`, zinc-50, zinc-400, zinc-600, zinc-950, `#383838`, `#ccc`, `#1a1a1a`, alpha borders) are left out.
- No font files: Geist and Geist Mono load from Google Fonts.
- `SafeHtml` has no visual output and no card; its rule is under Patterns.
- No bundle is built. Each preview is HTML that uses the tokens and the shared `components/bundle.css`.
