import type { DemoStore } from "./demo-store";

const DAY_MS = 24 * 60 * 60 * 1000;

/** The first data of the demo (openspec changes 261222-0653, design.md §2; 261223-1515, RA8; 261226-1414, NS6). */
export function createDemoData(): DemoStore {
  const now = Date.now();
  return {
    telegram: { connected: false, frequency: "once_a_day" },
    agentTokens: [
      {
        id: 1,
        name: "Claude",
        createdAt: new Date(now - 3 * DAY_MS).toISOString(),
        lastUsedAt: null,
      },
    ],
  };
}
