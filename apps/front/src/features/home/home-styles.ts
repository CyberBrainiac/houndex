// The class lists of the home page (openspec change 261223-1353). The rules are in
// docs/design-system/README.md: "Type", "Spacing and layout" and "Shape".

/** The `h2` of a part. */
export const TITLE =
  "text-title-mobile text-balance md:text-title-tablet lg:text-title";

/** The width of a part. The carousel is the one part from edge to edge. */
export const PART = "mx-auto w-full max-w-296 px-4";

/** The space of a part with no panel, so its text is in line with the text of the panels. */
export const INSET = "px-2 md:px-4 lg:px-8";

/** A large round area. */
export const PANEL =
  "rounded-panel-mobile md:rounded-panel-tablet lg:rounded-panel";
export const PANEL_PADDING = "p-6 md:p-10 lg:p-16";

/** Two columns, one below the other on a phone. */
export const COLUMNS =
  "grid gap-7 md:grid-cols-2 md:items-center md:gap-10 lg:gap-18";

/** Secondary text of a part. */
export const TEXT = "max-w-136 text-pretty text-muted";

/** The status of a vacancy or an application. */
export const STATUS_CHIP =
  "flex-none rounded-pill bg-surface-strong px-3.5 py-1";
