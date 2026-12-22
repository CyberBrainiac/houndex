"use client";

import { TEXT_LINK } from "@/components/styles";
import { getErrorMessage } from "@/lib/errors";
import { useSetStatus } from "./use-set-status";

/** Hides the vacancy with no question: the customer can undo it (openspec change 261222-0655, VP6). */
export function NotInterestedButton({ vacancyId }: { vacancyId: number }) {
  const { mutate, isPending, error } = useSetStatus(vacancyId);
  return (
    <>
      <button
        type="button"
        disabled={isPending}
        onClick={() => mutate("not_interested")}
        className={TEXT_LINK}
      >
        Not interested
      </button>
      {error && <p role="alert">{getErrorMessage(error)}</p>}
    </>
  );
}
