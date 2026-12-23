import type { Metadata } from "next";
import Link from "next/link";
import { NavLinks } from "@/components/nav-links";
import { SignOutButton } from "@/components/sign-out-button";
import { MUTED } from "@/components/styles";
import { paths } from "@/lib/routes";
import { getOptionalSession } from "@/lib/session/session";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

const ITEMS = [
  { href: paths.vacancies, label: "Vacancies" },
  { href: paths.applications, label: "Applications" },
  { href: paths.searchRequests, label: "Search requests" },
  { href: paths.settings, label: "Settings" },
];
const ADMIN_ITEMS = [{ href: paths.scrapeStatus, label: "Scrape status" }];

/**
 * The header of the protected pages (openspec change 261222-0652, PS2).
 * It reads the session only for the item of the admin. Each page has its own guard (261222-0651, PA3).
 * After an error of the session, the page shows the error screen below this header (261223-1514, DS6).
 */
export default async function ProtectedLayout({ children }: LayoutProps<"/">) {
  const session = await getOptionalSession();
  const isAdmin = session?.roles.includes("admin") ?? false;
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-500 p-4">
        <Link href={paths.home}>Houndex</Link>
        {/* On a small screen, the navigation goes to its own line. */}
        <div className="order-last w-full md:order-none md:w-auto md:flex-1">
          <NavLinks
            label="Main"
            items={isAdmin ? [...ITEMS, ...ADMIN_ITEMS] : ITEMS}
          />
        </div>
        <SignOutButton />
      </header>
      <p role="note" className={`px-4 pt-4 text-center ${MUTED}`}>
        Demo data: the pages do not use the server yet, and a page reload
        deletes your changes.
      </p>
      {children}
    </>
  );
}
