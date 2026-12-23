"use client";

import type { SiteSearchProgress } from "@repo/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getSearchProgress } from "./search-progress.api";

const QUERY_KEY = ["search-progress"];
const NEXT_REQUEST_MS = 3_000;

/** True while the search of one or more sites runs. */
export function isSearching(sites: SiteSearchProgress[]): boolean {
  return sites.some(({ state }) => state === "searching");
}

function doneCount(sites: SiteSearchProgress[]): number {
  return sites.reduce((sum, { queriesDone }) => sum + queriesDone, 0);
}

/** True when a search ended after `before`, so the feed can have new vacancies (PG7). */
function hasNewData(
  before: SiteSearchProgress[],
  after: SiteSearchProgress[],
): boolean {
  return (
    doneCount(after) > doneCount(before) ||
    (isSearching(before) && !isSearching(after))
  );
}

/**
 * The search progress of the customer. It loads again each 3 seconds while a search runs, and
 * it loads the vacancies again after each done search (openspec change 261223-1516, PG6, PG7).
 * An error gives an empty list (PG9).
 */
export function useSearchProgress(enabled: boolean): SiteSearchProgress[] {
  const queryClient = useQueryClient();
  const { data, error } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async ({ signal }) => {
      const before = queryClient.getQueryData<SiteSearchProgress[]>(QUERY_KEY);
      const after = await getSearchProgress({ signal });
      if (before && hasNewData(before, after)) {
        void queryClient.invalidateQueries({ queryKey: ["vacancies"] });
      }
      return after;
    },
    enabled,
    // A new request each time that the feed opens.
    staleTime: 0,
    // React Query sends no request while the browser tab is hidden.
    refetchInterval: ({ state }) =>
      isSearching(state.data ?? []) ? NEXT_REQUEST_MS : false,
  });
  return error ? [] : (data ?? []);
}
