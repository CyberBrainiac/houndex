import { demoCall } from "@/lib/demo/demo-store";

// The data functions of the Telegram part, with demo data
// (openspec changes 261222-0657, SG4, and 261226-1414, NS6).

export type TelegramFrequency = "twice_a_day" | "once_a_day" | "every_two_days";

export interface TelegramSettings {
  connected: boolean;
  frequency: TelegramFrequency;
}

export function getTelegramSettings({
  signal,
}: { signal?: AbortSignal } = {}): Promise<TelegramSettings> {
  return demoCall((store) => store.telegram, signal);
}

export function updateTelegramFrequency(
  frequency: TelegramFrequency,
): Promise<void> {
  return demoCall((store) => {
    store.telegram.frequency = frequency;
  });
}

/** The change of the bot opens Telegram here, with a one-time code. */
export function connectTelegram(): Promise<void> {
  return demoCall((store) => {
    store.telegram.connected = true;
  });
}

export function disconnectTelegram(): Promise<void> {
  return demoCall((store) => {
    store.telegram.connected = false;
  });
}
