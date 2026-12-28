"use client";

import { SEARCH_REQUEST_LIMITS } from "@repo/shared";
import { useQuery } from "@tanstack/react-query";
import { ErrorBlock } from "@/components/error-block";
import { LIMIT_TEXT, type SearchRequestInput } from "./search-request";
import { SearchRequestForm } from "./search-request-form";
import { SearchRequestSaved } from "./search-request-saved";
import { createSearchRequest, listSearchRequests } from "./search-requests.api";
import { useSearchRequestMutation } from "./use-search-request-mutation";

/** The limit check, then the form (openspec change 261222-0653, SP6). */
export function NewSearchRequest() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["search-requests"],
    queryFn: ({ signal }) => listSearchRequests({ signal }),
  });
  const creation = useSearchRequestMutation(
    ({ input }: { input: SearchRequestInput; first: boolean }) =>
      createSearchRequest(input),
  );

  // Before the limit check: the new search request can be the last one.
  if (creation.isSuccess) {
    return <SearchRequestSaved first={creation.variables.first} />;
  }
  if (isPending) return <p>Loading…</p>;
  if (error) return <ErrorBlock error={error} onRetry={() => refetch()} />;
  // Not during a save: the list loads again before the success view shows.
  if (data.length >= SEARCH_REQUEST_LIMITS.requests && !creation.isPending) {
    return <p>{LIMIT_TEXT}</p>;
  }

  return (
    <SearchRequestForm
      pending={creation.isPending}
      error={creation.error}
      onSave={(fields) =>
        creation.mutate({
          input: { ...fields, siteFilters: [] },
          first: data.length === 0,
        })
      }
    />
  );
}
