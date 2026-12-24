import type { SiteSearchProgress } from "@repo/shared";
import { CARD } from "@/components/styles";
import { siteName } from "@/features/vacancies/vacancy";
import { isSearching } from "./use-search-progress";

/** The running search and the sites with a failed search (openspec change 261223-1516, PG6, PG8). */
export function SearchProgress({ sites }: { sites: SiteSearchProgress[] }) {
  return (
    <>
      {isSearching(sites) && (
        <div role="status" className={CARD}>
          <p>Houndex searches the sites now. New vacancies show here.</p>
          <ul>
            {sites.map(({ site, queriesDone, queriesTotal }) => (
              <li key={site}>
                {`${siteName(site)}: ${queriesDone} of ${queriesTotal} searches done`}
              </li>
            ))}
          </ul>
        </div>
      )}
      {sites
        .filter(({ state }) => state === "failed")
        .map(({ site }) => (
          <p key={site}>
            {`The last search on ${siteName(site)} did not work. Houndex searches again at 10:00 and 18:00 Kyiv time.`}
          </p>
        ))}
    </>
  );
}
