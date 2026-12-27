import type { NotificationSettings } from "@repo/shared";
import { api } from "@/lib/api";

// The calls to /notification-settings (openspec change 261226-1414, NS5).

export function getNotificationSettings({
  signal,
}: { signal?: AbortSignal } = {}): Promise<NotificationSettings> {
  return api.get("/notification-settings", { signal });
}

export function updateNotificationSettings(
  settings: NotificationSettings,
): Promise<NotificationSettings> {
  return api.put("/notification-settings", settings);
}
