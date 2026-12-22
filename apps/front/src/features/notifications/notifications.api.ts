import { demoCall } from "@/lib/demo/demo-store";

// The data functions of the notifications (openspec change 261222-0657, SG3, SG4).

export type DigestFrequency = "twice_a_day" | "once_a_day" | "every_two_days";

export interface NotificationSettings {
  telegramConnected: boolean;
  emailDigest: boolean;
  /** For Telegram and email. */
  frequency: DigestFrequency;
}

export type DigestInput = Pick<
  NotificationSettings,
  "emailDigest" | "frequency"
>;

export function getNotificationSettings({
  signal,
}: { signal?: AbortSignal } = {}): Promise<NotificationSettings> {
  return demoCall((store) => store.notificationSettings, signal);
}

export function updateNotificationSettings(
  input: DigestInput,
): Promise<NotificationSettings> {
  return demoCall((store) => Object.assign(store.notificationSettings, input));
}

/** The change of the bot opens Telegram here, with a one-time code. */
export function connectTelegram(): Promise<void> {
  return demoCall((store) => {
    store.notificationSettings.telegramConnected = true;
  });
}

export function disconnectTelegram(): Promise<void> {
  return demoCall((store) => {
    store.notificationSettings.telegramConnected = false;
  });
}
