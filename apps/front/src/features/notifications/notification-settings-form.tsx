"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { CtaButton } from "@/components/cta-button";
import { PawTrail } from "@/components/paw-trail";
import { SECTION_HEADING } from "@/components/styles";
import { getErrorMessage } from "@/lib/errors";
import {
  updateNotificationSettings,
  type DigestFrequency,
  type DigestInput,
} from "./notifications.api";

const FREQUENCIES: readonly [DigestFrequency, label: string][] = [
  ["twice_a_day", "2 times a day"],
  ["once_a_day", "1 time a day"],
  ["every_two_days", "1 time in 2 days"],
];
const CHOICE = "flex items-center gap-2";
const MARK = "size-4 accent-zinc-900 dark:accent-zinc-100";

/** The email digest and one frequency for both channels (openspec change 261222-0657, SG3). */
export function NotificationSettingsForm({
  emailDigest,
  frequency,
}: DigestInput) {
  const queryClient = useQueryClient();
  const { mutate, reset, isPending, isSuccess, error } = useMutation({
    mutationFn: updateNotificationSettings,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["notification-settings"] }),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    mutate({
      emailDigest: form.has("emailDigest"),
      // Only the 3 radio buttons give this value.
      frequency: form.get("frequency") as DigestFrequency,
    });
  }

  return (
    <form
      onSubmit={submit}
      // A new choice is not saved yet: the message of the last save goes away.
      onChange={() => reset()}
      className="flex w-full flex-col items-start gap-6"
    >
      <h2 className={SECTION_HEADING}>Digest</h2>
      <label className={CHOICE}>
        <input
          type="checkbox"
          name="emailDigest"
          defaultChecked={emailDigest}
          className={MARK}
        />
        Send the digest to my email
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend className="pb-2">Frequency</legend>
        {FREQUENCIES.map(([value, label]) => (
          <label key={value} className={CHOICE}>
            <input
              type="radio"
              name="frequency"
              value={value}
              defaultChecked={value === frequency}
              className={MARK}
            />
            {label}
          </label>
        ))}
      </fieldset>
      {error && <p role="alert">{getErrorMessage(error)}</p>}
      <CtaButton type="submit" disabled={isPending}>
        Save
      </CtaButton>
      {isSuccess && (
        <div className="flex flex-col items-center gap-3">
          <PawTrail play />
          <p role="status">The settings are saved.</p>
        </div>
      )}
    </form>
  );
}
