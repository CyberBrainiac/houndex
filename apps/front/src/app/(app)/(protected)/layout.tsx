import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { getOptionalSession } from "@/lib/session/session";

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
      <SiteHeader session={await getOptionalSession()} />
      {children}
    </>
  );
}
