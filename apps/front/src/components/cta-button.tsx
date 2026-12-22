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
// (openspec change 261222-1403, DC3, DC4). Rules: docs/design-system/components/CtaButton/README.md.

type CtaSize = "regular" | "compact";

const CTA =
  "inline-flex items-center rounded-md bg-zinc-900 text-white hover:bg-zinc-700 disabled:cursor-default disabled:bg-zinc-500 dark:bg-zinc-100 dark:text-black dark:hover:bg-zinc-300 dark:disabled:bg-zinc-500";
const CTA_SIZE: Record<CtaSize, string> = {
  regular: "gap-2 px-4 py-2",
  compact: "gap-1.5 px-3 py-1.5 text-sm",
};
const PAW_SIZE: Record<CtaSize, string> = {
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
  /** `compact` inside a block. */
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
