import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";
import { paths } from "@/lib/routes";
import { requireSession } from "@/lib/session/guard";

export const metadata: Metadata = { title: "Agent access" };

export default async function AgentAccessPage() {
  await requireSession(paths.agentAccess);
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Agent access</h1>
    </main>
  );
}
