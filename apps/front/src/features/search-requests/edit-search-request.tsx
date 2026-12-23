"use client";

import { useQuery } from "@tanstack/react-query";
import { ErrorBlock } from "@/components/error-block";
import { ApiError } from "@/lib/api";
import type { SearchRequestInput } from "./search-request";
import { SearchRequestForm } from "./search-request-form";
import { SearchRequestSaved } from "./search-request-saved";
import { getSearchRequest, updateSearchRequest } from "./search-requests.api";
import { useSearchRequestMutation } from "./use-search-request-mutation";

/** Loads one search request, then shows the form (openspec change 261222-0653, SP7). */
export function EditSearchRequest({ id }: { id: number }) {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["search-requests", id],
    queryFn: ({ signal }) => getSearchRequest(id, { signal }),
  });
  const update = useSearchRequestMutation((input: SearchRequestInput) =>
    updateSearchRequest(id, input),
  );

  if (update.isSuccess) return <SearchRequestSaved />;
  if (isPending) return <p>Loading…</p>;
  if (error) {
    // A retry cannot help when the search request does not exist.
    const isMissing = error instanceof ApiError && error.status === 404;
    return (
      <ErrorBlock
        error={error}
        onRetry={isMissing ? undefined : () => refetch()}
      />
    );
  }

  return (
    <SearchRequestForm
      initial={data}
      pending={update.isPending}
      error={update.error}
      // The form does not show the site filters, so the save keeps them (openspec change 261223-1515, RA3).
      onSave={(fields) =>
        update.mutate({ ...fields, siteFilters: data.siteFilters })
      }
    />
  );
}
