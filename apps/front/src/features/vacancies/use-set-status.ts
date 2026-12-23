"use client";

import type { ChosenStatus } from "@repo/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setVacancyStatus } from "./vacancies.api";

/**
 * Saves the status of a vacancy, then loads the vacancies and the applications again
 * (openspec change 261222-0655, VP5).
 */
export function useSetStatus(vacancyId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: ChosenStatus) => setVacancyStatus(vacancyId, status),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["vacancies"] }),
        queryClient.invalidateQueries({ queryKey: ["applications"] }),
      ]),
  });
}
