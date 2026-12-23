import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";
import { AccountSettings } from "@/features/account/account-settings";
import { paths } from "@/lib/routes";
import { requireSession } from "@/lib/session/guard";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  // The browser gets only the fields that the page shows (SEC-02.5).
  const { name, email } = await requireSession(paths.settings);
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Account</h1>
      <AccountSettings name={name} email={email} />
    </main>
  );
}
