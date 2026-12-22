import type { SVGProps } from "react";

/** The paw print of docs/design-system/assets/Paws/paw-bean.svg in the text color. Decoration only. */
export function Paw(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 12.4c-3 0-5.7 2.7-5.7 5.2 0 1.8 1.3 2.8 2.9 2.8 1.2 0 1.8-.6 2.8-.6s1.6.6 2.8.6c1.6 0 2.9-1 2.9-2.8 0-2.5-2.7-5.2-5.7-5.2z" />
      <ellipse
        cx="5.1"
        cy="10.6"
        rx="1.9"
        ry="2.5"
        transform="rotate(-24 5.1 10.6)"
      />
      <ellipse
        cx="9.1"
        cy="6.3"
        rx="2"
        ry="2.7"
        transform="rotate(-8 9.1 6.3)"
      />
      <ellipse
        cx="14.9"
        cy="6.3"
        rx="2"
        ry="2.7"
        transform="rotate(8 14.9 6.3)"
      />
      <ellipse
        cx="18.9"
        cy="10.6"
        rx="1.9"
        ry="2.5"
        transform="rotate(24 18.9 10.6)"
      />
    </svg>
  );
}
