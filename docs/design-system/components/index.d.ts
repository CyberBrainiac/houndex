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

/** apps/front/src/app/not-found.tsx. The Next.js page of an unknown URL and of notFound(); takes no props. */
export declare function NotFound(): React.ReactElement;
