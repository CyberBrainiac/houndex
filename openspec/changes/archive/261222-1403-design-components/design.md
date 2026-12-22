# Design — 261222-1403 Design components

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                 | Reason                                                                                                              |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| DC1 | `body` uses `--font-sans`: Geist, then Arial. `global-error.tsx` has no font variable, so it shows Arial.                                                                                                                                                | The template sets all text in Geist. The page of a broken root layout must not need the font.                       |
| DC2 | The focus ring is one rule for `:focus-visible` in the base layer of `globals.css`.                                                                                                                                                                      | No link, button or field can miss it.                                                                               |
| DC3 | The components use the Tailwind class pairs of the template, not the classes `hx-*` of `bundle.css`. The two animations are `@theme` values in `globals.css`.                                                                                            | The template gives these pairs for the code. One style system stays in the app.                                     |
| DC4 | `CtaLink` has the look of `CtaButton` and renders a link of Next.js. A page uses it when its main action opens another page.                                                                                                                             | A link must stay a link: the person can open it in a new tab, and a screen reader says "link".                      |
| DC5 | `PawTrail({ play })` renders the 5 prints with `aria-hidden`. The message next to it has `role="status"`.                                                                                                                                                | The prints are decoration. The message carries the meaning.                                                         |
| DC6 | The app serves copies of the pictures from `public/illustrations/`. `DogPicture({ name })` renders them with `alt=""` at 240×180 and with no image optimizer.                                                                                            | `docs/` is not in the image of the front app. The files are small WebP files already.                               |
| DC7 | `ErrorBlock` uses the compact CTA, and `ErrorScreen` uses the regular CTA. The texts and the actions stay.                                                                                                                                               | The requirements of `front-error-ui` do not change.                                                                 |
| DC8 | `styles.ts` exports the class lists that more than one page uses: `PAGE`, `WIDE_PAGE`, `SCREEN`, `HEADING`, `SECTION_HEADING`, `TEXT_LINK`, `CARD`, `FIELD`, `MUTED`. They use only the tokens, the 3 type styles and the spacing steps of the template. | The template has no component for a field, a card or a table. One place makes a later change of the template small. |

## 2. Shapes

```tsx
// apps/front/src/components/cta-button.tsx
export interface CtaButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'regular' | 'compact';
}
export function CtaButton(props: CtaButtonProps): ReactElement; // type="button" by default
export function CtaLink(props: { href: string; size?: 'regular' | 'compact'; children: ReactNode }): ReactElement;

// apps/front/src/components/paw-trail.tsx
export function PawTrail(props: { play: boolean }): ReactElement;

// apps/front/src/components/dog-picture.tsx
export type DogPictureName = 'sad-dog-error' | 'sad-dog-not-found' | 'happy-dog-hello' | 'happy-dog-saved';
export function DogPicture(props: { name: DogPictureName }): ReactElement;
```

## 3. Not in this change

| Item                                             | Where it goes                                         |
| ------------------------------------------------ | ----------------------------------------------------- |
| The options `paw` and `animation` of `CtaButton` | The first screen that needs a CTA with no paw         |
| `happy-dog-found`                                | The first success screen for new vacancies            |
| Toasts and dialogs                               | A later change (`docs/frontend-error-handling.md` §7) |
