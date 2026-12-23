"use client";

import type { ChosenStatus, VacancyStatus } from "@repo/shared";
import { FormField } from "@/components/form-field";
import { FIELD } from "@/components/styles";
import { getErrorMessage } from "@/lib/errors";
import { useSetStatus } from "./use-set-status";
import { CHOSEN_STATUSES, STATUS_LABELS } from "./vacancy";

export interface StatusControlProps {
  vacancyId: number;
  status: VacancyStatus;
}

/** Saves a new status at once (openspec change 261222-0655, VP4). */
export function StatusControl({ vacancyId, status }: StatusControlProps) {
  const { mutate, isPending, variables, error } = useSetStatus(vacancyId);
  // During the save: the new value. After an error: the value of the query data, so the old one.
  const shown = isPending ? variables : status;
  return (
    <div className="w-full max-w-60">
      <FormField
        label="Status"
        error={error ? getErrorMessage(error) : undefined}
      >
        {(field) => (
          <select
            {...field}
            // The page of a new vacancy sets "viewed" at this moment.
            value={shown === "new" ? "viewed" : shown}
            disabled={isPending}
            onChange={(event) => mutate(event.target.value as ChosenStatus)}
            className={FIELD}
          >
            {CHOSEN_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        )}
      </FormField>
    </div>
  );
}
