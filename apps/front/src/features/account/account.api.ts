import { demoCall, resetDemoStore } from "@/lib/demo/demo-store";

/** Deletes the account and all its data. In the demo, the data starts again (openspec change 261222-0657, SG2). */
export function deleteAccount(): Promise<void> {
  return demoCall(() => resetDemoStore());
}
