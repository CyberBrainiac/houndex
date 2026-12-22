import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";
import { paths } from "@/lib/routes";
import { requireAdmin } from "@/lib/session/guard";

export const metadata: Metadata = { title: "Scrape status" };

export default async function ScrapeStatusPage() {
  await requireAdmin(paths.scrapeStatus);
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Scrape status</h1>
    </main>
  );
}
