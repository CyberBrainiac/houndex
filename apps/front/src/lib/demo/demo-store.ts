import { wait } from "@repo/shared";
import type { AgentToken } from "@/features/agent-access/agent-tokens.api";
import type { NotificationSettings } from "@/features/notifications/notifications.api";
import { createDemoData } from "./demo-data";

// The demo data of the browser: only the notifications and the agent tokens, which have no endpoint yet
// (openspec changes 261222-0653, SP1, SP2; 261223-1515, RA8).
// It stays in the memory of the page: a reload makes a new store.
// Only the data functions of src/features/ use it. A back change replaces their bodies.

export interface DemoStore {
  notificationSettings: NotificationSettings;
  agentTokens: AgentToken[];
}

/** The time of one demo call, so the person sees the loading state of a page. */
const DEMO_DELAY_MS = 300;

let store: DemoStore | undefined;

/** The demo store of this browser tab. The Next server has one memory for all persons, so it throws there. */
export function demoStore(): DemoStore {
  if (typeof window === "undefined") {
    throw new Error("The demo store exists only in the browser");
  }
  store ??= createDemoData();
  return store;
}

/** Starts again with the first demo data. The tests give their own data. */
export function resetDemoStore(data?: Partial<DemoStore>): void {
  // A copy: a change of the store must not change the data of the caller.
  store = { ...createDemoData(), ...structuredClone(data) };
}

/** One call of the demo: waits, runs the action on the store and gives a copy of the result. */
export async function demoCall<T>(
  action: (store: DemoStore) => T,
  signal?: AbortSignal,
): Promise<T> {
  await wait(DEMO_DELAY_MS, signal);
  return structuredClone(action(demoStore()));
}
