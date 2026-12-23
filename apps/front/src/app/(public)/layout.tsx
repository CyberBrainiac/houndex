import Link from "next/link";
import { TEXT_LINK } from "@/components/styles";
import { paths } from "@/lib/routes";
import { getOptionalSession } from "@/lib/session/session";

/** The header and the footer of the public pages (openspec change 261222-0652, PS2). */
export default async function PublicLayout({ children }: LayoutProps<"/">) {
  const session = await getOptionalSession();
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-500 p-4">
        <Link href={paths.home}>Houndex</Link>
        {session ? (
          <Link href={paths.vacancies} className={TEXT_LINK}>
            Open vacancies
          </Link>
        ) : (
          <Link href={paths.signIn} className={TEXT_LINK}>
            Sign in
          </Link>
        )}
      </header>
      {children}
      <footer className="flex flex-wrap justify-center gap-4 p-4 text-sm">
        <Link href={paths.privacy} className={TEXT_LINK}>
          Privacy policy
        </Link>
        <Link href={paths.terms} className={TEXT_LINK}>
          Terms of use
        </Link>
      </footer>
    </>
  );
}
