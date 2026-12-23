import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";
import { NewSearchRequest } from "@/features/search-requests/new-search-request";
import { paths } from "@/lib/routes";
import { requireSession } from "@/lib/session/guard";

export const metadata: Metadata = { title: "New search request" };

export default async function NewSearchRequestPage() {
  await requireSession(paths.newSearchRequest);
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>New search request</h1>
      <NewSearchRequest />
    </main>
  );
}
