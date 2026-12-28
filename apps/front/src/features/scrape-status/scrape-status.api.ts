import type { ScrapeStatus } from "@repo/shared";
import { api } from "@/lib/api";

/** The last cycle and the runs of the sites (openspec changes 261222-0658, SS1; 261223-1515, RA1). */
export function getScrapeStatus({
  signal,
}: { signal?: AbortSignal } = {}): Promise<ScrapeStatus> {
  return api.get("/admin/scrape-status", { signal });
}
