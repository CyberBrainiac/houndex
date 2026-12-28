"use client";

import type { VacancyDetails as VacancyData } from "@repo/shared";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect } from "react";
import { ErrorBlock } from "@/components/error-block";
import { HEADING, PAGE, SECTION_HEADING, TEXT_LINK } from "@/components/styles";
import { ApiError } from "@/lib/api";
import { paths } from "@/lib/routes";
import { StatusControl } from "./status-control";
import { useSetStatus } from "./use-set-status";
import { getVacancy } from "./vacancies.api";
import { VacancyFacts } from "./vacancy-facts";

/** A new vacancy becomes "viewed" one time. An error shows no message: the next visit does it again (VP3). */
function useMarkViewed(id: number, isNew: boolean): void {
  const { mutate } = useSetStatus(id);
  useEffect(() => {
    if (isNew) mutate("viewed");
  }, [isNew, mutate]);
}

function VacancyContent({ vacancy }: { vacancy: VacancyData }) {
  // The description is plain text of a site: React shows HTML in it as text (SEC-03.4).
  const paragraphs = vacancy.description
    .split("\n")
    .filter((line) => line.trim() !== "");
  return (
    <>
      {vacancy.closed && <p>This vacancy is closed.</p>}
      <VacancyFacts vacancy={vacancy} />
      <StatusControl vacancyId={vacancy.id} status={vacancy.status} />
      <h2 className={SECTION_HEADING}>Description</h2>
      <div className="flex flex-col gap-3 wrap-anywhere">
        {paragraphs.map((text, i) => (
          <p key={i}>{text}</p>
        ))}
      </div>
      {vacancy.hrEmail && <p>HR contact: {vacancy.hrEmail}</p>}
    </>
  );
}

/** The page of one vacancy, with its `main` and `h1` (openspec change 261222-0655, VP1). */
export function VacancyDetails({ id }: { id: number }) {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["vacancies", "detail", id],
    queryFn: ({ signal }) => getVacancy(id, { signal }),
  });
  useMarkViewed(id, data?.status === "new");
  // A retry cannot help when the vacancy does not exist (VP7).
  const isMissing = error instanceof ApiError && error.status === 404;

  return (
    <main className={PAGE}>
      <Link href={paths.vacancies} className={TEXT_LINK}>
        Back to vacancies
      </Link>
      <h1 className={HEADING}>{data?.title ?? "Vacancy"}</h1>
      {isPending && <p>Loading…</p>}
      {error && (
        <ErrorBlock
          error={error}
          onRetry={isMissing ? undefined : () => refetch()}
        />
      )}
      {data && <VacancyContent vacancy={data} />}
    </main>
  );
}
