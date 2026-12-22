import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CtaButton } from "@/components/cta-button";
import { HEADING, SCREEN, TEXT_LINK } from "@/components/styles";
import { startDemoSession } from "@/lib/session/actions";
import { getSession, isDemoMode } from "@/lib/session/session";
import { signInTarget } from "@/lib/session/sign-in-target";

export const metadata: Metadata = { title: "Sign in" };

// The sign-in change replaces the demo buttons (openspec change 261222-0651, design.md §4).
export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const target = signInTarget((await searchParams).next);
  if (await getSession()) redirect(target);

  return (
    <main className={SCREEN}>
      <h1 className={HEADING}>Sign in to Houndex</h1>
      {isDemoMode() ? (
        <form
          action={startDemoSession}
          className="flex flex-wrap items-center justify-center gap-4"
        >
          <input type="hidden" name="next" value={target} />
          <CtaButton type="submit" name="role" value="customer">
            Continue as a demo customer
          </CtaButton>
          <button type="submit" name="role" value="admin" className={TEXT_LINK}>
            Continue as a demo admin
          </button>
        </form>
      ) : (
        <p>Sign-in is not available yet.</p>
      )}
    </main>
  );
}
