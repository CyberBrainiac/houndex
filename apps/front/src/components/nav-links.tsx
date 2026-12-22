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
}

/** A navigation with one active item at most (openspec change 261222-0652, PS3). */
export function NavLinks({ label, items }: NavLinksProps) {
  const active = activeHref(usePathname(), items);
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2">
        {items.map(({ href, label: text }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={href === active ? "page" : undefined}
              className={`inline-block rounded-md border px-3 py-1.5 ${
                href === active
                  ? "border-zinc-500"
                  : "border-transparent underline underline-offset-4"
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
