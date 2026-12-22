# Design system

This folder is the repository copy of the [Houndex design system](https://claude.ai/artifact/BVLksqvHL4Vv4uTp29HC8Q) artifact. The artifact shows the tokens and the component previews in a browser; it is private until its owner shares it.

| File                                  | Content                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `README.md`                           | The usage rules: voice, color, type, spacing, shape, states, patterns.                                       |
| `tokens.json`                         | The tokens: colors in the light and dark theme, type, spacing, radius.                                       |
| `components/<Component>/README.md`    | When to use the component, what you supply, its anatomy with tokens.                                         |
| `components/<Component>/preview.html` | The static markup of the component. It shows its colors only in the artifact page, which adds the token CSS. |
| `components/index.d.ts`               | The props of the components.                                                                                 |

When a value in the front app changes (`globals.css`, a component class), update `tokens.json` and the rule here in the same commit, then ask Claude to re-sync the artifact.

Houndex is a job search tool. It keeps people informed about new vacancies on job aggregator platforms, saves company information and HR contacts, and helps to find people on LinkedIn. The interface is quiet and neutral: a white or near-black page, zinc grays, one amber signal for app-wide states, and the Geist family. Build new screens from these tokens and the four components in `components/`.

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
- Neutral first. Use the semantic tokens, not the palette: `action` with `on-action` for the primary button, `border` for a container edge, `muted` for secondary text.
- Amber means a state of the whole app: `warning-surface` with `on-warning-surface`, in ConnectionBanner only. Never use amber for decoration.
- There is no red. An error is a neutral block or screen with plain text and a way out.
- The grays are Tailwind zinc and the amber is Tailwind amber (Tailwind CSS 4, `oklch` values). In Tailwind, write the class pair that each token's note gives, for example `bg-zinc-900 dark:bg-zinc-100` for `action`.
- Known gaps, kept exact from the code: `muted` is 4.1:1 on `background` in dark (below 4.5:1); `on-action` on `action-hover` is 2.0:1 in dark (the button has no dark hover class); `border` is 1.5:1 and 1.9:1, so it marks a container, never a control.

### Type

- Set all text in Geist (`--font-sans`) and code in Geist Mono (`--font-mono`). Both load from Google Fonts through `next/font/google`.
- Three styles: `heading` for the title of a full-page screen, `body` for default text and the regular button, `small` for the banner, the compact button and the Error ID.
- Weight 600 is for `heading` only. Buttons and links stay at 400.
- Known issue: `globals.css` sets `body { font-family: Arial, Helvetica, sans-serif }`. Text outside an element with `font-sans` renders in Arial, so the error screens show Arial today. Put `font-sans` on `<body>` (or remove that rule) to get Geist everywhere.

### Spacing and layout

- Spacing is the Tailwind 4 scale (multiples of 0.25rem, 4px). The steps in use are `space-1.5`, `space-2`, `space-3`, `space-4`, `space-6`, `space-8`.
- A full-page screen is a centered column that fills the free height (`flex-1`): `space-8` padding, `space-6` between title, actions and notes, text centered, actions in a wrapping row with `space-4` gaps.
- A banner spans the full width above the page content, `space-2` by `space-4` padding, text centered.
- A block sits where its data would be, at the full width of its container, content aligned to the start, `space-4` padding and `space-3` gaps.

### Shape, borders, shadows

- One radius: `radius-md` (6px) for buttons and blocks. Nothing is fully round.
- Edges are 1px solid `border`. No shadows, no gradients, no images.

### States and motion

- Hover: the primary button changes its fill to `action-hover`. A link stays underlined.
- Focus: the code sets no focus style, so the browser default outline shows. Keep it visible; do not remove outlines.
- No motion. Color changes are instant.

### Patterns without a component

- Primary button: `action` fill, `on-action` label, `radius-md`. Regular size: `body`, padding `space-2` by `space-4` (`rounded-md bg-zinc-900 px-4 py-2 text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-black`). Compact size: `small`, padding `space-1.5` by `space-3`. One primary button in a block or screen.
- Text link: inherits the text color, underlined, 4px under the text (`underline underline-offset-4`).
- Outside HTML (a vacancy description) renders only through `SafeHtml`, which sanitizes it. Never use `dangerouslySetInnerHTML` in another file.

### Where a message goes

Choose the place of a message (inline message, error block, banner, toast, dialog, error screen) with [`frontend-error-handling.md`](../frontend-error-handling.md) §5.1. ErrorBlock, ConnectionBanner, ErrorScreen and NotFound are the patterns that are built.

## Iconography

- There is no icon set and no logo yet. Set the name "Houndex" in Geist type.
- The SVG files in `apps/front/public/` and `favicon.ico` come from the create-next-app template (Next.js and Vercel marks). They are not Houndex assets; do not use them.
- No emoji in the UI.

## Not synced

- `apps/front/src/app/page.tsx` is still the create-next-app template. Its classes (`rounded-full` buttons, `text-3xl`, `text-lg`, zinc-50, zinc-400, zinc-600, zinc-950, `#383838`, `#ccc`, `#1a1a1a`, alpha borders) are left out.
- No font files: Geist and Geist Mono load from Google Fonts.
- No logos or icons: the repository has none of its own.
- `SafeHtml` has no visual output and no card; its rule is under Patterns.
- Components took the read-only route: no bundle was built. Each preview is a static rendition of the component's Tailwind classes, drawn with these tokens.
