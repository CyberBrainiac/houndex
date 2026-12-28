"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

/**
 * A mutation of the search requests. The vacancy feed depends on them, so both load again
 * (openspec change 261222-0653, SP4).
 */
export function useSearchRequestMutation<TInput, TResult>(
  mutationFn: (input: TInput) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["search-requests"] }),
        queryClient.invalidateQueries({ queryKey: ["vacancies"] }),
      ]),
  });
}
