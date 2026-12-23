import { CtaLink } from "@/components/cta-button";
import { DogPicture } from "@/components/dog-picture";
import { TEXT_LINK } from "@/components/styles";
import { INTRO, PRICE } from "@/features/home/home-content";
import {
  AgentPart,
  BenefitsPart,
  ListPart,
  SecurityPart,
  StepsPart,
  TrackerPart,
} from "@/features/home/home-parts";
import { PANEL, PART, TEXT, TITLE } from "@/features/home/home-styles";
import { paths } from "@/lib/routes";
import { getOptionalSession } from "@/lib/session/session";

/** It asks for no data, so it opens also when the back app does not run (openspec change 261223-1353, HL6). */
export default async function HomePage() {
  const session = await getOptionalSession();
  const mainAction = session ? (
    <CtaLink href={paths.vacancies} size="large">
      Open vacancies
    </CtaLink>
  ) : (
    <CtaLink href={paths.signIn} size="large">
      Sign in
    </CtaLink>
  );
  return (
    <main className="flex w-full flex-col gap-18 pt-3 md:gap-22 md:pt-4 lg:gap-28">
      <section className={PART}>
        <div
          className={`flex flex-col items-center gap-5 bg-surface px-6 pt-6 pb-8 md:flex-row-reverse md:gap-6 md:p-10 lg:gap-8 lg:py-14 lg:pr-14 lg:pl-16 ${PANEL}`}
        >
          <DogPicture
            name="happy-dog-hello"
            className="w-70 flex-none md:w-74 lg:w-116"
          />
          <div className="flex flex-1 flex-col items-start gap-5 md:gap-6 lg:gap-7">
            <h1 className="text-display-mobile text-balance md:text-display-tablet lg:text-display">
              {INTRO.title}
            </h1>
            <p className="max-w-lg text-lead text-pretty">{INTRO.text}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {mainAction}
              <a
                href="#how-it-works"
                className={`flex min-h-11 items-center ${TEXT_LINK}`}
              >
                See how it works
              </a>
            </div>
            <p className={TEXT}>{INTRO.note}</p>
          </div>
        </div>
      </section>
      <ListPart />
      <StepsPart />
      <BenefitsPart />
      <TrackerPart />
      <AgentPart />
      <SecurityPart />
      <section className={PART}>
        <div
          className={`flex flex-col items-center gap-5 bg-surface-strong px-6 pt-8 pb-9 text-center md:px-10 md:pt-10 md:pb-12 lg:px-16 lg:pt-14 lg:pb-16 ${PANEL}`}
        >
          <DogPicture
            name="happy-dog-found"
            loading="lazy"
            className="md:w-70 lg:w-80"
          />
          <h2 className={TITLE}>{PRICE.title}</h2>
          <p className="max-w-lg text-lead text-balance">{PRICE.text}</p>
          {mainAction}
        </div>
      </section>
    </main>
  );
}
