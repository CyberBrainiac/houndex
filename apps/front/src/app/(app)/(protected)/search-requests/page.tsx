import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";
import { SearchRequestList } from "@/features/search-requests/search-request-list";
import { paths } from "@/lib/routes";
import { requireSession } from "@/lib/session/guard";

export const metadata: Metadata = { title: "Search requests" };

export default async function SearchRequestsPage() {
  await requireSession(paths.searchRequests);
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Search requests</h1>
      <SearchRequestList />
    </main>
  );
}
