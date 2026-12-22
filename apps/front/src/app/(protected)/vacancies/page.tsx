import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";
import { paths } from "@/lib/routes";
import { requireSession } from "@/lib/session/guard";

export const metadata: Metadata = { title: "Vacancies" };

export default async function VacanciesPage() {
  await requireSession(paths.vacancies);
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Vacancies</h1>
    </main>
  );
}
