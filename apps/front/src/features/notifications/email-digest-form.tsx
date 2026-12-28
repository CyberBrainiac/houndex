"use client";

import type { NotificationSettings } from "@repo/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MUTED, TEXT_LINK } from "@/components/styles";
import { updateNotificationSettings } from "./notifications.api";
import { CHOICE, MARK, SettingsForm } from "./settings-form";

const SUPPORT_EMAIL = "support@houndex.online";

/** The email digest: on or off, with no frequency (openspec changes 261226-1414, NS5, and 261226-1417, WH7). */
export function EmailDigestForm({
  emailDigest,
  emailStopped,
}: NotificationSettings) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: updateNotificationSettings,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["notification-settings"] }),
  });
  return (
    <SettingsForm
      action="Save"
      save={save}
      onSave={(form) => save.mutate({ emailDigest: form.has("emailDigest") })}
    >
      {emailStopped && (
        <p>
          The digest is off: the email service cannot send to your address.
          Write to{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className={TEXT_LINK}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      )}
      <label className={CHOICE}>
        <input
          type="checkbox"
          name="emailDigest"
          defaultChecked={emailDigest}
          className={MARK}
        />
        Send the digest to my email
      </label>
      <p className={MUTED}>
        One email a day at most, at about 19:00 Kyiv time. No new vacancies, no
        email.
      </p>
    </SettingsForm>
  );
}
