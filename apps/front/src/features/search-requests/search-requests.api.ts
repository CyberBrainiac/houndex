import { demoError } from "@/lib/demo/demo-error";
import { demoCall, type DemoStore } from "@/lib/demo/demo-store";
import {
  LIMIT_TEXT,
  MAX_SEARCH_REQUESTS,
  type SearchRequest,
  type SearchRequestInput,
} from "./search-request";

// The data functions of the search requests (openspec change 261222-0653, SP3).
// The back change replaces the bodies, for example `api.get("/search-requests", { signal })`.

interface ReadOptions {
  signal?: AbortSignal;
}

function find(store: DemoStore, id: number): SearchRequest {
  const item = store.searchRequests.find((request) => request.id === id);
  if (!item) {
    throw demoError("RESOURCE_NOT_FOUND", `Search request ${id} not found`);
  }
  return item;
}

export function listSearchRequests({ signal }: ReadOptions = {}): Promise<
  SearchRequest[]
> {
  return demoCall((store) => store.searchRequests, signal);
}

export function getSearchRequest(
  id: number,
  { signal }: ReadOptions = {},
): Promise<SearchRequest> {
  return demoCall((store) => find(store, id), signal);
}

export function createSearchRequest(
  input: SearchRequestInput,
): Promise<SearchRequest> {
  return demoCall((store) => {
    if (store.searchRequests.length >= MAX_SEARCH_REQUESTS) {
      throw demoError("BAD_REQUEST", LIMIT_TEXT);
    }
    const id = Math.max(0, ...store.searchRequests.map((item) => item.id)) + 1;
    const item = { id, ...input };
    store.searchRequests.push(item);
    return item;
  });
}

export function updateSearchRequest(
  id: number,
  input: SearchRequestInput,
): Promise<SearchRequest> {
  return demoCall((store) => Object.assign(find(store, id), input));
}

export function deleteSearchRequest(id: number): Promise<void> {
  return demoCall((store) => {
    const item = find(store, id);
    store.searchRequests = store.searchRequests.filter((it) => it !== item);
  });
}
