import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";
import { feedPath, parseFeedFilters } from "@/features/vacancies/feed-filters";
import { VacancyFeed } from "@/features/vacancies/vacancy-feed";
import { requireSession } from "@/lib/session/guard";

export const metadata: Metadata = { title: "Vacancies" };

export default async function VacanciesPage({
  searchParams,
}: PageProps<"/vacancies">) {
  const filters = parseFeedFilters(await searchParams);
  // The sign-in opens the same list again (openspec change 261222-0654, VF2).
  await requireSession(feedPath(filters));
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Vacancies</h1>
      <VacancyFeed filters={filters} />
    </main>
  );
}
