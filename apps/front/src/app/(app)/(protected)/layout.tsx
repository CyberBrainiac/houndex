import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { MUTED } from "@/components/styles";
import { getSession, isDemoMode } from "@/lib/session/session";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * The header of the protected pages (openspec change 261223-1352, SH1).
 * It reads the session only for the header. Each page has its own guard (261222-0651, PA3).
 */
export default async function ProtectedLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader session={await getSession()} />
      {isDemoMode() && (
        <p role="note" className={`px-4 pt-4 text-center ${MUTED}`}>
          Demo mode: the vacancies are not real, and a page reload deletes your
          changes.
        </p>
      )}
      {children}
    </>
  );
}
