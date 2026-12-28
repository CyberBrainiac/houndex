import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";

export const metadata: Metadata = { title: "Terms of use" };

// The developer writes the legal text before the launch (openspec change 261222-0652, PS8).
export default function TermsPage() {
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Terms of use</h1>
      <p>The text of this page is not ready yet.</p>
    </main>
  );
}
