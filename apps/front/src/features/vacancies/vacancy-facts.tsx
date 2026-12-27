import {
  formatKyivDate,
  formatKyivDateTime,
  placeText,
  salaryText,
  type Vacancy,
} from "@repo/shared";
import { MUTED } from "@/components/styles";
import { SourceLinks } from "./source-links";

/** The parts that a card and the page of a vacancy both show (openspec change 261222-0654, design.md §3). */
export function VacancyFacts({ vacancy }: { vacancy: Vacancy }) {
  return (
    <>
      <div>
        <p>{vacancy.companyName ?? "Company not shown"}</p>
        <p>{salaryText(vacancy.salary)}</p>
        <p>{placeText(vacancy)}</p>
      </div>
      <div className={MUTED}>
        <p>Published: {formatKyivDate(vacancy.publishedAt)}</p>
        <p>Checked: {formatKyivDateTime(vacancy.lastCheckedAt)}</p>
      </div>
      <SourceLinks sources={vacancy.sources} />
    </>
  );
}
