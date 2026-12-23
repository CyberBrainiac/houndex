import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";
import { ApplicationList } from "@/features/vacancies/application-list";
import { paths } from "@/lib/routes";
import { requireSession } from "@/lib/session/guard";

export const metadata: Metadata = { title: "Applications" };

export default async function ApplicationsPage() {
  await requireSession(paths.applications);
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Applications</h1>
      <ApplicationList />
    </main>
  );
}
