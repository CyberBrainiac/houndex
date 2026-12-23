import { api } from "@/lib/api";

/** Deletes the account and all its data (openspec changes 261222-0657, SG2; 261223-1515, RA1). */
export function deleteAccount(): Promise<void> {
  return api.delete("/me");
}
