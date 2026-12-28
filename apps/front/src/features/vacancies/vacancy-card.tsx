import type { Vacancy } from "@repo/shared";
import Link from "next/link";
import { CARD, TEXT_LINK } from "@/components/styles";
import { paths } from "@/lib/routes";
import { NotInterestedButton } from "./not-interested-button";
import { STATUS_LABELS } from "./vacancy";
import { VacancyFacts } from "./vacancy-facts";

/** One vacancy of the feed. */
export function VacancyCard({ vacancy }: { vacancy: Vacancy }) {
  return (
    <article className={CARD}>
      <h2>
        <Link href={paths.vacancy(vacancy.id)} className={TEXT_LINK}>
          {vacancy.title}
        </Link>
      </h2>
      <VacancyFacts vacancy={vacancy} />
      <p>Status: {STATUS_LABELS[vacancy.status]}</p>
      {vacancy.status !== "not_interested" && (
        <NotInterestedButton vacancyId={vacancy.id} />
      )}
    </article>
  );
}
