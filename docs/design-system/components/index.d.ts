import type * as React from 'react';

/** apps/front/src/components/connection-banner.tsx. Reads the connection status itself; takes no props. Renders nothing while online. */
export declare function ConnectionBanner(): React.ReactElement | null;

/** apps/front/src/components/error-block.tsx */
export interface ErrorBlockProps {
  /** The caught value. The text comes from getErrorMessage(error). */
  error: unknown;
  /** Shows the button "Try again". Give none when a retry cannot help (`404`). */
  onRetry?: () => void;
}
export declare function ErrorBlock(props: ErrorBlockProps): React.ReactElement;

/** apps/front/src/components/error-screen.tsx */
export interface ErrorScreenProps {
  /** The value that was thrown. It can be a value that is not an Error. */
  error: unknown;
  /** The `retry` of Next.js: loads the data again and renders again. */
  retry: () => void;
}
export declare function ErrorScreen(props: ErrorScreenProps): React.ReactElement;

/** apps/front/src/components/cta-button.tsx. The code has no `paw` and no `animation` yet: each CTA has both. */
export interface CtaButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** `large`: lead text, 22px paw, for the home page. `regular` (default): body text, 18px paw. `compact`: small text, 16px paw. */
  size?: 'large' | 'regular' | 'compact';
  /** Shows the bean paw print before the label. Default `true`. */
  paw?: boolean;
  /** The paw animation. `press` (default) plays on each click. `null`: no animation. */
  animation?: 'press' | null;
  /** The label: a short imperative with no period. */
  children: React.ReactNode;
}
export declare function CtaButton(props: CtaButtonProps): React.ReactElement;

/** apps/front/src/components/paw-trail.tsx */
export interface PawTrailProps {
  /** Starts the stamp animation one time. Set it when a save succeeds; the prints then stay. */
  play: boolean;
}
export declare function PawTrail(props: PawTrailProps): React.ReactElement;

/** apps/front/src/app/not-found.tsx. The Next.js page of an unknown URL and of notFound(); takes no props. */
export declare function NotFound(): React.ReactElement;

/** The header of all pages, except the error pages. Not in the code yet (change 261223-1352). */
export interface SiteHeaderProps {
  /** `null` for a person with no session: the header then shows "Sign in". */
  session: { name: string; email: string; roles: string[] } | null;
}
export declare function SiteHeader(props: SiteHeaderProps): React.ReactElement;

/** The language dropdown under the globe icon. Not in the code yet: it needs the translations. */
export interface LanguageMenuProps {
  /** The language of the page. */
  current: 'uk' | 'ru' | 'en';
}
export declare function LanguageMenu(props: LanguageMenuProps): React.ReactElement;

/** A loop of cards with a cut card on each side. Not in the code yet (change 261223-1353). */
export interface CarouselProps {
  /** The name of the list for screen readers, for example "Benefits of Houndex". */
  label: string;
  /** The word for one card in the labels of the buttons, for example "benefit". */
  itemName: string;
  /** 7 or more: the loop needs 5 visible cards on a desktop and one hidden card on each side. */
  items: readonly { title: string; text: string }[];
}
export declare function Carousel(props: CarouselProps): React.ReactElement;
