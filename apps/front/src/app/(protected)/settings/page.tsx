import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";
import { paths } from "@/lib/routes";
import { requireSession } from "@/lib/session/guard";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  await requireSession(paths.settings);
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Account</h1>
    </main>
  );
}
