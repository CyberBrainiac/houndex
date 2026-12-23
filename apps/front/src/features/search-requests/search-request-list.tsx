"use client";

import { SEARCH_REQUEST_LIMITS, type SearchRequest } from "@repo/shared";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { CtaLink } from "@/components/cta-button";
import { ErrorBlock } from "@/components/error-block";
import { CARD, TEXT_LINK } from "@/components/styles";
import { getErrorMessage } from "@/lib/errors";
import { paths } from "@/lib/routes";
import { LIMIT_TEXT } from "./search-request";
import { deleteSearchRequest, listSearchRequests } from "./search-requests.api";
import { useSearchRequestMutation } from "./use-search-request-mutation";

function SearchRequestItem({ item }: { item: SearchRequest }) {
  const deletion = useSearchRequestMutation(deleteSearchRequest);
  return (
    <li className={CARD}>
      <p>Keywords: {item.keywords.join(", ")}</p>
      <p>Excluded words: {item.excludeWords.join(", ") || "none"}</p>
      <p>
        Minimum salary:{" "}
        {item.minSalaryUsd === null ? "none" : `${item.minSalaryUsd} USD`}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <Link href={paths.searchRequest(item.id)} className={TEXT_LINK}>
          Edit
        </Link>
        <ConfirmButton
          label="Delete"
          question="Delete this search request?"
          confirmLabel="Delete"
          pending={deletion.isPending}
          onConfirm={() => deletion.mutate(item.id)}
        />
      </div>
      {deletion.error && <p role="alert">{getErrorMessage(deletion.error)}</p>}
    </li>
  );
}

/** The list, the limit and the delete (openspec change 261222-0653, SP6). */
export function SearchRequestList() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["search-requests"],
    queryFn: ({ signal }) => listSearchRequests({ signal }),
  });
  if (isPending) return <p>Loading…</p>;
  if (error) return <ErrorBlock error={error} onRetry={() => refetch()} />;

  return (
    <>
      {data.length === 0 ? (
        <p>
          You have no search requests. Create one, and Houndex finds the
          vacancies for it.
        </p>
      ) : (
        <ul className="flex w-full flex-col gap-4">
          {data.map((item) => (
            <SearchRequestItem key={item.id} item={item} />
          ))}
        </ul>
      )}
      {data.length < SEARCH_REQUEST_LIMITS.requests ? (
        <CtaLink href={paths.newSearchRequest}>Create a search request</CtaLink>
      ) : (
        <p>{LIMIT_TEXT}</p>
      )}
    </>
  );
}
