// The class lists of the parts that have no component in docs/design-system/
// (openspec changes 261222-1403, DC8, and 261223-1453, WL2, WL5). They use only its tokens, type styles and spacing steps.

const PAGE_COLUMN =
  "mx-auto flex w-full flex-1 flex-col items-start gap-6 px-4 py-8";

/** The `main` of a page with content. */
export const PAGE = `${PAGE_COLUMN} max-w-3xl`;

/** The `main` of a page with a wide table. */
export const WIDE_PAGE = `${PAGE_COLUMN} max-w-6xl`;

/** The `main` of a full-page screen with a picture, a title and actions. */
export const SCREEN =
  "flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center";

/** The `h1` of a page. The only use of the weight 600. */
export const HEADING = "text-2xl font-semibold";

/** The `h2` of a part of a page. */
export const SECTION_HEADING = "w-full border-b border-line pb-2";

/** A link, or a button for a secondary action. */
export const TEXT_LINK =
  "underline underline-offset-4 disabled:cursor-default disabled:text-muted";

/** A list item or a block on the page. */
export const CARD =
  "flex w-full flex-col items-start gap-3 rounded-card border border-line p-6";

/** A link or a button in an open menu of the header. */
export const HEADER_MENU_ITEM =
  "flex min-h-11 w-full items-center rounded-pill px-4 text-left hover:bg-surface-strong disabled:cursor-default disabled:text-muted";

/** A text field, a text area or a select. */
export const FIELD =
  "w-full rounded-field border border-border bg-background px-4 py-2 disabled:text-muted";

/** Secondary text, for example the dates of a vacancy or the help of a field. */
export const MUTED = "text-sm text-muted";
