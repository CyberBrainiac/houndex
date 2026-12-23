"use client";

import { useQuery } from "@tanstack/react-query";
import { DemoNotice } from "@/components/demo-notice";
import { ErrorBlock } from "@/components/error-block";
import { NotificationSettingsForm } from "./notification-settings-form";
import { getNotificationSettings } from "./notifications.api";
import { TelegramConnection } from "./telegram-connection";

/** Loads the settings one time for the two parts of the page (openspec change 261222-0657, SG8). */
export function NotificationsView() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["notification-settings"],
    queryFn: ({ signal }) => getNotificationSettings({ signal }),
  });
  if (isPending) return <p>Loading…</p>;
  if (error) return <ErrorBlock error={error} onRetry={() => refetch()} />;
  return (
    <>
      <DemoNotice />
      <TelegramConnection connected={data.telegramConnected} />
      <NotificationSettingsForm
        emailDigest={data.emailDigest}
        frequency={data.frequency}
      />
    </>
  );
}
