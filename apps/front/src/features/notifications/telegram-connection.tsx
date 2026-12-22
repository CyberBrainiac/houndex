"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { SECTION_HEADING, TEXT_LINK } from "@/components/styles";
import { getErrorMessage } from "@/lib/errors";
import { connectTelegram, disconnectTelegram } from "./notifications.api";

/** A separate action, not a field of the form (openspec change 261222-0657, SG4). */
export function TelegramConnection({ connected }: { connected: boolean }) {
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => (connected ? disconnectTelegram() : connectTelegram()),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["notification-settings"] }),
  });
  return (
    <>
      <h2 className={SECTION_HEADING}>Telegram</h2>
      <p>
        {connected
          ? "Telegram is connected. The bot sends the new vacancies to you."
          : "Telegram is not connected."}
      </p>
      <button
        type="button"
        disabled={isPending}
        onClick={() => mutate()}
        className={TEXT_LINK}
      >
        {connected ? "Disconnect Telegram" : "Connect Telegram"}
      </button>
      {error && <p role="alert">{getErrorMessage(error)}</p>}
    </>
  );
}
