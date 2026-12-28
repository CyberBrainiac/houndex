import { demoError } from "@/lib/demo/demo-error";
import { demoCall } from "@/lib/demo/demo-store";

// The data functions of the agent tokens (openspec change 261222-0657, SG5-SG7).

/** The data of a token. It never has the text of the token (SEC-02.4). */
export interface AgentToken {
  id: number;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export const MAX_AGENT_TOKENS = 5;
export const TOKEN_LIMIT_TEXT = `You have ${MAX_AGENT_TOKENS} of ${MAX_AGENT_TOKENS} tokens. Revoke one to create another.`;

export function listAgentTokens({
  signal,
}: { signal?: AbortSignal } = {}): Promise<AgentToken[]> {
  return demoCall((store) => store.agentTokens, signal);
}

/** The only function that gives the text of a token, one time. */
export function createAgentToken(name: string): Promise<{ token: string }> {
  return demoCall(({ agentTokens }) => {
    if (agentTokens.length >= MAX_AGENT_TOKENS) {
      throw demoError("BAD_REQUEST", TOKEN_LIMIT_TEXT);
    }
    const id = Math.max(0, ...agentTokens.map((item) => item.id)) + 1;
    agentTokens.push({
      id,
      name,
      createdAt: new Date().toISOString(),
      lastUsedAt: null,
    });
    return { token: `demo-token-${id}-not-real` };
  });
}

export function revokeAgentToken(id: number): Promise<void> {
  return demoCall((store) => {
    if (!store.agentTokens.some((item) => item.id === id)) {
      throw demoError("RESOURCE_NOT_FOUND", `Token ${id} not found`);
    }
    store.agentTokens = store.agentTokens.filter((item) => item.id !== id);
  });
}
