import type { SiteSearchProgress } from "@repo/shared";
import { api } from "@/lib/api";

/** The search on each site for the session user (openspec change 261223-1516, PG1). */
export function getSearchProgress({
  signal,
}: { signal?: AbortSignal } = {}): Promise<SiteSearchProgress[]> {
  return api.get("/search-progress", { signal });
}
