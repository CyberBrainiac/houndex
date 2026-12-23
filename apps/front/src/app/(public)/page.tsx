import { CtaLink } from "@/components/cta-button";
import { DogPicture } from "@/components/dog-picture";
import { HEADING, SCREEN } from "@/components/styles";
import { paths } from "@/lib/routes";
import { getOptionalSession } from "@/lib/session/session";

export default async function HomePage() {
  const session = await getOptionalSession();
  return (
    <main className={SCREEN}>
      <DogPicture name="happy-dog-hello" />
      <h1 className={HEADING}>
        Find IT vacancies from all sites in one place.
      </h1>
      <div className="flex max-w-xl flex-col gap-3">
        <p>
          Houndex searches Djinni, DOU and Happy Monday two times a day. It
          joins the duplicates and hides the old vacancies.
        </p>
        <p>
          Create a search request, read the new vacancies and keep your
          applications in one list.
        </p>
      </div>
      {session ? (
        <CtaLink href={paths.vacancies}>Open vacancies</CtaLink>
      ) : (
        <CtaLink href={paths.signIn}>Sign in</CtaLink>
      )}
    </main>
  );
}
