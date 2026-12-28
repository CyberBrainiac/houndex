"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavItem {
  href: string;
  label: string;
}

/** The item with the longest `href` that is the path or a parent of the path. */
function activeHref(path: string, items: readonly NavItem[]): string | null {
  let active: string | null = null;
  for (const { href } of items) {
    const fits = path === href || path.startsWith(`${href}/`);
    if (fits && href.length > (active?.length ?? 0)) active = href;
  }
  return active;
}

export interface NavLinksProps {
  /** The name of the navigation for screen readers. */
  label: string;
  items: readonly NavItem[];
  /** `page`: on the page. `header`: in the bar of the header. `menu`: a column in an open menu. */
  place?: "page" | "header" | "menu";
}

/** A navigation with one active item at most (openspec changes 261222-0652, PS3, and 261223-1352, design.md §2). */
export function NavLinks({ label, items, place = "page" }: NavLinksProps) {
  const active = activeHref(usePathname(), items);
  return (
    <nav aria-label={label}>
      <ul
        className={
          place === "menu" ? "flex flex-col gap-1" : "flex flex-wrap gap-1"
        }
      >
        {items.map(({ href, label: text }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={href === active ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-pill px-4 ${
                href === active
                  ? place === "page"
                    ? "bg-surface-strong"
                    : "bg-background"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {text}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
