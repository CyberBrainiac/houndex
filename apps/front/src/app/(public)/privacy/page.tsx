import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";

export const metadata: Metadata = { title: "Privacy policy" };

// The developer writes the legal text before the launch (openspec change 261222-0652, PS8).
export default function PrivacyPage() {
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Privacy policy</h1>
      <p>The text of this page is not ready yet.</p>
    </main>
  );
}
