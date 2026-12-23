import type { Metadata } from "next";
import { HEADING, WIDE_PAGE } from "@/components/styles";
import { ScrapeStatusView } from "@/features/scrape-status/scrape-status-view";
import { paths } from "@/lib/routes";
import { requireAdmin } from "@/lib/session/guard";

export const metadata: Metadata = { title: "Scrape status" };

export default async function ScrapeStatusPage() {
  await requireAdmin(paths.scrapeStatus);
  return (
    <main className={WIDE_PAGE}>
      <h1 className={HEADING}>Scrape status</h1>
      <ScrapeStatusView />
    </main>
  );
}
