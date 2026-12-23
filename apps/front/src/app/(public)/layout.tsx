import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { TEXT_LINK } from "@/components/styles";
import { paths, SOURCE_CODE_URL } from "@/lib/routes";
import { getOptionalSession } from "@/lib/session/session";

const FOOTER_LINK = `flex min-h-11 items-center ${TEXT_LINK}`;

/** The header and the footer of the public pages (openspec change 261223-1352, SH1, SH7). */
export default async function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader session={await getOptionalSession()} />
      {children}
      <footer className="flex flex-wrap justify-center gap-x-6 px-4 py-6 text-sm text-muted">
        <Link href={paths.privacy} className={FOOTER_LINK}>
          Privacy policy
        </Link>
        <Link href={paths.terms} className={FOOTER_LINK}>
          Terms of use
        </Link>
        <a href={SOURCE_CODE_URL} className={FOOTER_LINK}>
          Source code
        </a>
      </footer>
    </>
  );
}
