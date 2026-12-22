import Link from "next/link";
import { CtaLink } from "@/components/cta-button";
import { DogPicture } from "@/components/dog-picture";
import { PawTrail } from "@/components/paw-trail";
import { TEXT_LINK } from "@/components/styles";
import { paths } from "@/lib/routes";

/** The success view in place of the form (openspec change 261222-0653, SP11). */
export function SearchRequestSaved({
  first = false,
}: {
  /** True for the first search request of the customer. */
  first?: boolean;
}) {
  return (
    <div className="flex w-full flex-col items-center gap-6 text-center">
      {first ? <DogPicture name="happy-dog-saved" /> : <PawTrail play />}
      <p role="status">The search request is saved.</p>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <CtaLink href={paths.vacancies}>Open vacancies</CtaLink>
        <Link href={paths.searchRequests} className={TEXT_LINK}>
          Open search requests
        </Link>
      </div>
    </div>
  );
}
