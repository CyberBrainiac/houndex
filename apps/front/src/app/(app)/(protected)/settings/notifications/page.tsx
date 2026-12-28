import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";
import { NotificationsView } from "@/features/notifications/notifications-view";
import { paths } from "@/lib/routes";
import { requireSession } from "@/lib/session/guard";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  await requireSession(paths.notifications);
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Notifications</h1>
      <NotificationsView />
    </main>
  );
}
