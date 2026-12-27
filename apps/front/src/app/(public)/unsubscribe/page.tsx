import type { Metadata } from "next";
import { HEADING, PAGE } from "@/components/styles";
import { UnsubscribeForm } from "@/features/unsubscribe/unsubscribe-form";
import { parseUnsubscribeToken } from "@/features/unsubscribe/unsubscribe.api";

export const metadata: Metadata = {
  title: "Email digest",
  robots: { index: false },
};

/** The link of the digest email opens this page, with no session (openspec change 261226-1416, UN3). */
export default async function UnsubscribePage({
  searchParams,
}: PageProps<"/unsubscribe">) {
  const token = parseUnsubscribeToken((await searchParams).token);
  return (
    <main className={PAGE}>
      <h1 className={HEADING}>Email digest</h1>
      <UnsubscribeForm token={token} />
    </main>
  );
}
