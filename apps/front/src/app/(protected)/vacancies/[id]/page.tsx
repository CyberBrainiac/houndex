import { parseId } from "@repo/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HEADING, PAGE } from "@/components/styles";
import { paths } from "@/lib/routes";
import { requireSession } from "@/lib/session/guard";

export const metadata: Metadata = { title: "Vacancy" };

export default async function VacancyPage({
  params,
}: PageProps<"/vacancies/[id]">) {
  const { id: text } = await params;
  await requireSession(paths.vacancy(text));
  const id = parseId(text);
  if (id === null) notFound();
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Vacancy</h1>
    </main>
  );
}
