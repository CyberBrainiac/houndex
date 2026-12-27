import type { NotificationSettings } from "@repo/shared";
import { api } from "@/lib/api";

// The calls to /notification-settings (openspec changes 261226-1414, NS5, and 261226-1417, WH7).

export function getNotificationSettings({
  signal,
}: { signal?: AbortSignal } = {}): Promise<NotificationSettings> {
  return api.get("/notification-settings", { signal });
}

export function updateNotificationSettings(
  settings: Pick<NotificationSettings, "emailDigest">,
): Promise<NotificationSettings> {
  return api.put("/notification-settings", settings);
}
