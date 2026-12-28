import { parseId } from "@repo/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HEADING, PAGE } from "@/components/styles";
import { EditSearchRequest } from "@/features/search-requests/edit-search-request";
import { paths } from "@/lib/routes";
import { requireSession } from "@/lib/session/guard";

export const metadata: Metadata = { title: "Search request" };

export default async function SearchRequestPage({
  params,
}: PageProps<"/search-requests/[id]">) {
  const { id: text } = await params;
  await requireSession(paths.searchRequest(text));
  const id = parseId(text);
  if (id === null) notFound();
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Search request</h1>
      <EditSearchRequest id={id} />
    </main>
  );
}
