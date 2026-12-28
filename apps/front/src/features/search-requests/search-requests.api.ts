import type { SearchRequest } from "@repo/shared";
import { api } from "@/lib/api";
import type { SearchRequestInput } from "./search-request";

// The data functions of the search requests (openspec changes 261222-0653, SP3; 261223-1515, RA1).

interface ReadOptions {
  signal?: AbortSignal;
}

export function listSearchRequests({ signal }: ReadOptions = {}): Promise<
  SearchRequest[]
> {
  return api.get("/search-requests", { signal });
}

export function getSearchRequest(
  id: number,
  { signal }: ReadOptions = {},
): Promise<SearchRequest> {
  return api.get(`/search-requests/${id}`, { signal });
}

export function createSearchRequest(
  input: SearchRequestInput,
): Promise<SearchRequest> {
  return api.post("/search-requests", input);
}

/** Replaces all fields: a missing list of site filters deletes them (openspec change 261223-0914, SA9). */
export function updateSearchRequest(
  id: number,
  input: SearchRequestInput,
): Promise<SearchRequest> {
  return api.put(`/search-requests/${id}`, input);
}

export function deleteSearchRequest(id: number): Promise<void> {
  return api.delete(`/search-requests/${id}`);
}
