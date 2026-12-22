"use client";

import {
  formatKyivDateTime,
  type ScrapeCycleState,
  type ScrapeSiteState,
  type ScrapeSiteStatus,
} from "@repo/shared";
import { useQuery } from "@tanstack/react-query";
import { ErrorBlock } from "@/components/error-block";
import { MUTED, TEXT_LINK } from "@/components/styles";
import { SITE_NAMES } from "@/features/vacancies/vacancy";
import { getScrapeStatus } from "./scrape-status.api";

const CYCLE_STATES: Record<ScrapeCycleState, string> = {
  running: "Running",
  late: "Late",
  done: "Done",
};
const SITE_STATES: Record<ScrapeSiteState, string> = {
  idle: "No run yet",
  running: "Running",
  stale: "No sign of life",
  done: "Done",
  failed: "Failed",
  blocked: "Blocked by the site",
  interrupted: "Interrupted",
};
const COLUMNS = [
  "Site",
  "State",
  "Queries",
  "Keyword",
  "Found",
  "New",
  "Started",
  "Duration",
  "Error",
];
const NO_VALUE = "–";
const CELL = "border-b border-zinc-500 px-3 py-2 text-left";
const siteNames: ReadonlyMap<string, string> = new Map(
  Object.entries(SITE_NAMES),
);

/** The texts of the cells after the name of the site. */
function cellsOf(item: ScrapeSiteStatus): (string | number)[] {
  const { queriesDone, queriesTotal, startedAt, durationSeconds } = item;
  return [
    SITE_STATES[item.state],
    queriesDone === null || queriesTotal === null
      ? NO_VALUE
      : `${queriesDone} of ${queriesTotal}`,
    item.currentQuery ?? NO_VALUE,
    item.found ?? NO_VALUE,
    item.newCount ?? NO_VALUE,
    startedAt === null ? NO_VALUE : formatKyivDateTime(startedAt),
    durationSeconds === null
      ? NO_VALUE
      : `${Math.floor(durationSeconds / 60)} min ${durationSeconds % 60} s`,
    item.errorKind ?? NO_VALUE,
  ];
}

function SiteTable({ sites }: { sites: ScrapeSiteStatus[] }) {
  return (
    // The keyboard can scroll the table on a small screen.
    <div
      role="region"
      aria-label="Sites"
      tabIndex={0}
      className="w-full overflow-x-auto"
    >
      <table className="w-full border-collapse text-sm whitespace-nowrap">
        <thead>
          <tr>
            {COLUMNS.map((name) => (
              <th key={name} scope="col" className={`${CELL} font-normal`}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sites.map((item) => (
            <tr key={item.site}>
              <th scope="row" className={`${CELL} font-normal`}>
                {siteNames.get(item.site) ?? item.site}
              </th>
              {cellsOf(item).map((text, i) => (
                <td key={COLUMNS[i + 1]} className={CELL}>
                  {text}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The state of the scraper for the admin. It only reads (openspec change 261222-0658, SS2-SS4). */
export function ScrapeStatusView() {
  const { data, dataUpdatedAt, error, isPending, isFetching, refetch } =
    useQuery({
      queryKey: ["scrape-status"],
      queryFn: ({ signal }) => getScrapeStatus({ signal }),
      refetchInterval: 30_000,
    });
  if (isPending) return <p>Loading…</p>;
  return (
    <>
      {/* After a failed load, the old data stays below (SS3). */}
      {error && <ErrorBlock error={error} onRetry={() => refetch()} />}
      {data && (
        <>
          <p>
            {data.cycle
              ? `Last cycle: ${formatKyivDateTime(data.cycle.startedAt)}. State: ${CYCLE_STATES[data.cycle.state]}.`
              : "No cycle yet."}
          </p>
          <SiteTable sites={data.sites} />
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={isFetching}
              onClick={() => refetch()}
              className={TEXT_LINK}
            >
              Load again
            </button>
            <p className={MUTED}>
              Loaded:{" "}
              {formatKyivDateTime(new Date(dataUpdatedAt).toISOString())}
            </p>
          </div>
        </>
      )}
    </>
  );
}
