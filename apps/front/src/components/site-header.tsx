import Link from "next/link";
import { paths } from "@/lib/routes";
import type { Session } from "@/lib/session/session";
import { CtaLink } from "./cta-button";
import { HeaderMenu } from "./header-menu";
import { NavLinks } from "./nav-links";
import { Paw } from "./paw";
import { SignOutButton } from "./sign-out-button";
import { HEADER_MENU_ITEM } from "./styles";

const ITEMS = [
  { href: paths.vacancies, label: "Vacancies" },
  { href: paths.applications, label: "Applications" },
  { href: paths.searchRequests, label: "Search requests" },
];

/** The items of the account. The link of the admin gives no access: the page has its own guard. */
function AccountItems({ session }: { session: Session }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="px-4 py-2 wrap-anywhere">
        <p>{session.name}</p>
        <p className="text-sm text-muted">{session.email}</p>
      </div>
      <Link href={paths.settings} className={HEADER_MENU_ITEM}>
        Settings
      </Link>
      {session.roles.includes("admin") && (
        <Link href={paths.scrapeStatus} className={HEADER_MENU_ITEM}>
          Scrape status
        </Link>
      )}
      <SignOutButton className={HEADER_MENU_ITEM} />
    </div>
  );
}

/**
 * The header of the public and the protected pages (openspec change 261223-1352, SH1-SH4, SH9).
 * The menus are Client Components: they get only the name and the email of the session (SH8).
 */
export function SiteHeader({ session }: { session: Session | null }) {
  return (
    <header className="relative z-10 mx-auto w-full max-w-296 px-4 pt-3 md:pt-4">
      <div className="flex flex-wrap items-center justify-between gap-x-2 rounded-panel-mobile bg-surface py-2 pr-2 pl-4 md:gap-x-3 md:py-2.5 md:pr-2.5 md:pl-6">
        <Link
          href={paths.home}
          className="flex min-h-11 items-center gap-2 text-subtitle"
        >
          <Paw className="size-6 flex-none -rotate-14 text-accent" />
          Houndex
        </Link>
        {session ? (
          <>
            <div className="hidden flex-1 md:block">
              <NavLinks label="Main" items={ITEMS} place="header" />
            </div>
            <div className="hidden md:block">
              <HeaderMenu label="Account" badge={session.name.charAt(0)}>
                <AccountItems session={session} />
              </HeaderMenu>
            </div>
            <div className="contents md:hidden">
              <HeaderMenu label="Menu" openLabel="Close" panel="bar">
                <NavLinks label="Main" items={ITEMS} place="menu" />
                <div className="mt-3 border-t border-line pt-3">
                  <AccountItems session={session} />
                </div>
              </HeaderMenu>
            </div>
          </>
        ) : (
          <CtaLink href={paths.signIn}>Sign in</CtaLink>
        )}
      </div>
    </header>
  );
}
