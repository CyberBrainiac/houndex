import type { ScrapeStatus } from "@repo/shared";
import { demoCall } from "@/lib/demo/demo-store";

/**
 * The last cycle and the runs of the sites. The sign-in change replaces the body with
 * `api.get<ScrapeStatus>("/admin/scrape-status", { signal })` (openspec change 261222-0658, SS1).
 */
export function getScrapeStatus({
  signal,
}: { signal?: AbortSignal } = {}): Promise<ScrapeStatus> {
  return demoCall((store) => store.scrapeStatus, signal);
}
