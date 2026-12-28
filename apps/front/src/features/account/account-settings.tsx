"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTransition } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { getErrorMessage } from "@/lib/errors";
import { endSession } from "@/lib/session/actions";
import { deleteAccount } from "./account.api";

export interface AccountSettingsProps {
  name: string;
  email: string;
}

/** The account and its deletion (openspec change 261222-0657, SG1, SG2). */
export function AccountSettings({ name, email }: AccountSettingsProps) {
  const queryClient = useQueryClient();
  const [ending, startTransition] = useTransition();
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => deleteAccount(),
    onSuccess: () => {
      // No data of the customer stays in the tab.
      queryClient.clear();
      startTransition(() => endSession());
    },
  });
  return (
    <>
      <div>
        <p>{`Name: ${name}`}</p>
        <p>{`Email: ${email}`}</p>
      </div>
      <ConfirmButton
        label="Delete the account"
        question="Delete the account and all its data? You cannot undo this."
        confirmLabel="Delete the account"
        pending={isPending || ending}
        onConfirm={() => mutate()}
      />
      {error && <p role="alert">{getErrorMessage(error)}</p>}
    </>
  );
}
