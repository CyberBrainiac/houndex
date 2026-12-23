import type { DemoStore } from "./demo-store";

const DAY_MS = 24 * 60 * 60 * 1000;

/** The first data of the demo (openspec changes 261222-0653, design.md §2; 261223-1515, RA8). */
export function createDemoData(): DemoStore {
  const now = Date.now();
  return {
    notificationSettings: {
      telegramConnected: false,
      // An email needs the consent of the customer (openspec change 261222-0657, SG3).
      emailDigest: false,
      frequency: "once_a_day",
    },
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
