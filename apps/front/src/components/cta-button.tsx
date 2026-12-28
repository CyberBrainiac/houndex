"use client";

import Link from "next/link";
import {
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import { Paw } from "./paw";

// The call to action: the one main action of a screen or a block
// (openspec changes 261222-1403, DC3, DC4, and 261223-1453, WL3, WL4). Rules: docs/design-system/components/CtaButton/README.md.

type CtaSize = "large" | "regular" | "compact";

const CTA =
  "inline-flex items-center rounded-pill bg-action whitespace-nowrap text-on-action hover:bg-action-hover disabled:cursor-default disabled:bg-muted";
const CTA_SIZE: Record<CtaSize, string> = {
  large: "min-h-14 gap-2.5 px-7 text-lead",
  regular: "min-h-11 gap-2 px-5",
  compact: "min-h-8 gap-1.5 px-3 text-sm",
};
const PAW_SIZE: Record<CtaSize, string> = {
  large: "size-5.5",
  regular: "size-4.5",
  compact: "size-4",
};
const PRESS = "animate-paw-press";

function CtaPaw({
  ref,
  size,
}: {
  ref: RefObject<SVGSVGElement | null>;
  size: CtaSize;
}) {
  return (
    <Paw
      ref={ref}
      className={`flex-none origin-[50%_60%] -rotate-14 ${PAW_SIZE[size]}`}
    />
  );
}

/** Plays the animation from the start, also on a fast second click. */
function press(paw: SVGSVGElement | null): void {
  if (!paw) return;
  paw.classList.remove(PRESS);
  // A read of the layout makes the browser forget the old animation.
  paw.getBoundingClientRect();
  paw.classList.add(PRESS);
  paw.addEventListener("animationend", () => paw.classList.remove(PRESS), {
    once: true,
  });
}

export interface CtaButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `compact` inside a block, `large` on the home page. */
  size?: CtaSize;
}

export function CtaButton({
  size = "regular",
  type = "button",
  onClick,
  children,
  ...rest
}: CtaButtonProps) {
  const paw = useRef<SVGSVGElement>(null);
  return (
    <button
      {...rest}
      type={type}
      onClick={(event) => {
        press(paw.current);
        onClick?.(event);
      }}
      className={`${CTA} ${CTA_SIZE[size]}`}
    >
      <CtaPaw ref={paw} size={size} />
      {children}
    </button>
  );
}

export interface CtaLinkProps {
  href: string;
  size?: CtaSize;
  children: ReactNode;
}

/** The CTA that opens another page. It stays a link for the browser and for screen readers. */
export function CtaLink({ href, size = "regular", children }: CtaLinkProps) {
  const paw = useRef<SVGSVGElement>(null);
  return (
    <Link
      href={href}
      onClick={() => press(paw.current)}
      className={`${CTA} ${CTA_SIZE[size]}`}
    >
      <CtaPaw ref={paw} size={size} />
      {children}
    </Link>
  );
}
