"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useId } from "react";
import { CtaLink } from "@/components/cta-button";
import { ErrorBlock } from "@/components/error-block";
import { CARD, SECTION_HEADING, TEXT_LINK } from "@/components/styles";
import { paths } from "@/lib/routes";
import { SourceLinks } from "./source-links";
import { StatusControl } from "./status-control";
import { listApplications } from "./vacancies.api";
import { STATUS_LABELS, type Vacancy } from "./vacancy";

/** The interviews need the attention of the customer first (openspec change 261222-0656, AP2). */
const SECTIONS = ["interview", "applied", "rejected"] as const;

function ApplicationSection({
  label,
  items,
}: {
  label: string;
  items: Vacancy[];
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex w-full flex-col gap-4">
      <h2 id={headingId} className={SECTION_HEADING}>
        {`${label} (${items.length})`}
      </h2>
      <ul className="flex flex-col gap-4">
        {items.map((vacancy) => (
          <li key={vacancy.id} className={CARD}>
            <h3>
              <Link href={paths.vacancy(vacancy.id)} className={TEXT_LINK}>
                {vacancy.title}
              </Link>
            </h3>
            <p>{vacancy.companyName ?? "Company not shown"}</p>
            {vacancy.closed && <p>Closed</p>}
            <SourceLinks sources={vacancy.sources} />
            <StatusControl vacancyId={vacancy.id} status={vacancy.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The applications by status (openspec change 261222-0656, AP2-AP4). */
export function ApplicationList() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["applications"],
    queryFn: ({ signal }) => listApplications({ signal }),
  });
  if (isPending) return <p>Loading…</p>;
  if (error) return <ErrorBlock error={error} onRetry={() => refetch()} />;
  if (data.length === 0) {
    return (
      <>
        <p>
          You have no applications. Set the status &quot;Applied&quot; on the
          page of a vacancy.
        </p>
        <CtaLink href={paths.vacancies}>Open vacancies</CtaLink>
      </>
    );
  }
  return SECTIONS.map((status) => {
    const items = data.filter((vacancy) => vacancy.status === status);
    if (items.length === 0) return null;
    return (
      <ApplicationSection
        key={status}
        label={STATUS_LABELS[status]}
        items={items}
      />
    );
  });
}
