"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { CtaLink } from "@/components/cta-button";
import { ErrorBlock } from "@/components/error-block";
import { TEXT_LINK } from "@/components/styles";
import { SearchProgress } from "@/features/search-progress/search-progress";
import {
  isSearching,
  useSearchProgress,
} from "@/features/search-progress/use-search-progress";
import { listSearchRequests } from "@/features/search-requests/search-requests.api";
import { paths } from "@/lib/routes";
import { FeedFilterForm } from "./feed-filter-form";
import { feedPath, type FeedFilters } from "./feed-filters";
import { listVacancies } from "./vacancies.api";
import { VacancyCard } from "./vacancy-card";

const PAGE_SIZE = 20;

/** The reason of an empty feed and the next step. */
function EmptyFeed({
  filters,
  total,
  searching,
}: {
  filters: FeedFilters;
  total: number;
  /** True while a search runs: the progress above the list tells it. */
  searching: boolean;
}) {
  if (total > 0) {
    return (
      <>
        <p>This page has no vacancies.</p>
        <Link href={feedPath({ ...filters, page: 1 })} className={TEXT_LINK}>
          Open the first page
        </Link>
      </>
    );
  }
  if (filters.status || filters.minSalary || filters.keyword) {
    // The link "Clear the filters" is in the filter form.
    return <p>No vacancies match the filters.</p>;
  }
  if (searching) return <p>No vacancies yet.</p>;
  return (
    <p>No vacancies yet. Houndex searches at 10:00 and 18:00 Kyiv time.</p>
  );
}

function PageLinks({
  filters,
  total,
}: {
  filters: FeedFilters;
  total: number;
}) {
  const { page } = filters;
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages < 2 || page > pages) return null;
  return (
    <nav
      aria-label="Pages"
      className="flex w-full flex-wrap items-center gap-4"
    >
      {page > 1 && (
        <Link
          href={feedPath({ ...filters, page: page - 1 })}
          className={TEXT_LINK}
        >
          Previous page
        </Link>
      )}
      <p>
        Page {page} of {pages}
      </p>
      {page < pages && (
        <Link
          href={feedPath({ ...filters, page: page + 1 })}
          className={TEXT_LINK}
        >
          Next page
        </Link>
      )}
    </nav>
  );
}

function VacancyList({
  filters,
  searching,
}: {
  filters: FeedFilters;
  searching: boolean;
}) {
  const { page, ...rest } = filters;
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["vacancies", filters],
    queryFn: ({ signal }) =>
      listVacancies(
        { ...rest, take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE },
        { signal },
      ),
  });
  if (isPending) return <p>Loading…</p>;
  if (error) return <ErrorBlock error={error} onRetry={() => refetch()} />;

  const { items, total } = data;
  if (items.length === 0) {
    return <EmptyFeed filters={filters} total={total} searching={searching} />;
  }
  return (
    <>
      <p role="status">{total === 1 ? "1 vacancy" : `${total} vacancies`}</p>
      {items.map((vacancy) => (
        <VacancyCard key={vacancy.id} vacancy={vacancy} />
      ))}
      <PageLinks filters={filters} total={total} />
    </>
  );
}

/** The filters come from the address (openspec change 261222-0654, VF1). */
export function VacancyFeed({ filters }: { filters: FeedFilters }) {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["search-requests"],
    queryFn: ({ signal }) => listSearchRequests({ signal }),
  });
  const sites = useSearchProgress(data !== undefined && data.length > 0);
  if (isPending) return <p>Loading…</p>;
  if (error) return <ErrorBlock error={error} onRetry={() => refetch()} />;
  if (data.length === 0) {
    return (
      <>
        <p>You have no search requests.</p>
        <CtaLink href={paths.newSearchRequest}>Create a search request</CtaLink>
      </>
    );
  }
  return (
    <>
      {/* The key makes new fields after "Back", so they show the filters of the address. */}
      <FeedFilterForm
        key={feedPath(filters)}
        filters={filters}
        keywords={data.flatMap(({ keywords }) => keywords)}
      />
      <SearchProgress sites={sites} />
      <VacancyList filters={filters} searching={isSearching(sites)} />
    </>
  );
}
