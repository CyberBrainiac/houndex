import Link from "next/link";
import { DogPicture } from "@/components/dog-picture";
import { HEADING, SCREEN, TEXT_LINK } from "@/components/styles";

// Next.js shows it for an unknown URL and for notFound(). It writes no log entry:
// a wrong URL is not a bug (openspec change 261203-1042, EP6).
export default function NotFound() {
  return (
    <main className={SCREEN}>
      <DogPicture name="sad-dog-not-found" />
      <h1 className={HEADING}>This page does not exist.</h1>
      <Link href="/" className={TEXT_LINK}>
        Go to the home page
      </Link>
    </main>
  );
}
