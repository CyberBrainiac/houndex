import { api } from "@/lib/api";

// The unsubscribe link of the email digest (openspec change 261226-1416).

/** The ID of a digest: UUID version 4 (UN1). */
const TOKEN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** The token of an address, or `null`. An address is outside data (SEC-02.1). */
export function parseUnsubscribeToken(value: unknown): string | null {
  return typeof value === "string" && TOKEN.test(value) ? value : null;
}

export function unsubscribe(token: string): Promise<void> {
  return api.post("/email-digests/unsubscribe", { token });
}
