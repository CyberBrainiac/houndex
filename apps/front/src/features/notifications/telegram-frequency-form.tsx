"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CHOICE, MARK, SettingsForm } from "./settings-form";
import {
  updateTelegramFrequency,
  type TelegramFrequency,
} from "./telegram.api";

const FREQUENCIES: readonly [TelegramFrequency, label: string][] = [
  ["twice_a_day", "2 times a day"],
  ["once_a_day", "1 time a day"],
  ["every_two_days", "1 time in 2 days"],
];

/** The frequency of the messages in Telegram (openspec change 261226-1414, NS6). */
export function TelegramFrequencyForm({
  frequency,
}: {
  frequency: TelegramFrequency;
}) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: updateTelegramFrequency,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["telegram-settings"] }),
  });
  return (
    <SettingsForm
      action="Save the frequency"
      save={save}
      onSave={(form) =>
        // Only the 3 radio buttons give this value.
        save.mutate(form.get("frequency") as TelegramFrequency)
      }
    >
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
    </SettingsForm>
  );
}
