"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTransition } from "react";
import { endSession } from "@/lib/session/actions";
import { TEXT_LINK } from "./styles";

/**
 * Ends the session. It clears the loaded data first: the cache stays in memory, and the next
 * person in the same tab must not see it (openspec change 261222-0651, PA9).
 */
export function SignOutButton() {
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        queryClient.clear();
        startTransition(() => endSession());
      }}
      className={TEXT_LINK}
    >
      Sign out
    </button>
  );
}
