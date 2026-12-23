import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CtaButton } from "@/components/cta-button";
import { HEADING, SCREEN } from "@/components/styles";
import { startDevSession } from "@/lib/session/actions";
import { getOptionalSession, isDevSessionOn } from "@/lib/session/session";
import { signInTarget } from "@/lib/session/sign-in-target";

export const metadata: Metadata = { title: "Sign in" };

// The sign-in change replaces the button of the developer (openspec change 261223-1514, DS10).
export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const target = signInTarget((await searchParams).next);
  if (await getOptionalSession()) redirect(target);

  return (
    <main className={SCREEN}>
      <h1 className={HEADING}>Sign in to Houndex</h1>
      {isDevSessionOn() ? (
        <form action={startDevSession}>
          <input type="hidden" name="next" value={target} />
          <CtaButton type="submit">Continue as the developer</CtaButton>
        </form>
      ) : (
        <p>Sign-in is not available yet.</p>
      )}
    </main>
  );
}
