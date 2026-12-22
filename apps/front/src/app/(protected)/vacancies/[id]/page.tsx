import { parseId } from "@repo/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VacancyDetails } from "@/features/vacancies/vacancy-details";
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
  return <VacancyDetails id={id} />;
}
