"use client";

import { useQuery } from "@tanstack/react-query";
import { DemoNotice } from "@/components/demo-notice";
import { ErrorBlock } from "@/components/error-block";
import { SECTION_HEADING } from "@/components/styles";
import { EmailDigestForm } from "./email-digest-form";
import { getNotificationSettings } from "./notifications.api";
import { TelegramConnection } from "./telegram-connection";
import { TelegramFrequencyForm } from "./telegram-frequency-form";
import { getTelegramSettings } from "./telegram.api";

/** The parts load and save apart: an error of one part does not touch the other (openspec change 261226-1414, NS5). */
export function NotificationsView() {
  return (
    <>
      <h2 className={SECTION_HEADING}>Email</h2>
      <EmailPart />
      <h2 className={SECTION_HEADING}>Telegram</h2>
      <DemoNotice>Demo data: the Telegram bot does not work yet.</DemoNotice>
      <TelegramPart />
    </>
  );
}

function EmailPart() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["notification-settings"],
    queryFn: ({ signal }) => getNotificationSettings({ signal }),
  });
  if (isPending) return <p>Loading…</p>;
  if (error) return <ErrorBlock error={error} onRetry={() => refetch()} />;
  return <EmailDigestForm {...data} />;
}

function TelegramPart() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["telegram-settings"],
    queryFn: ({ signal }) => getTelegramSettings({ signal }),
  });
  if (isPending) return <p>Loading…</p>;
  if (error) return <ErrorBlock error={error} onRetry={() => refetch()} />;
  return (
    <>
      <TelegramConnection connected={data.connected} />
      <TelegramFrequencyForm frequency={data.frequency} />
    </>
  );
}
