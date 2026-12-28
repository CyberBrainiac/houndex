import { Carousel } from "@/components/carousel";
import { Paw } from "@/components/paw";
import { TEXT_LINK } from "@/components/styles";
import { SOURCE_CODE_URL } from "@/lib/routes";
import {
  AGENT,
  BENEFITS,
  LIST,
  SECURITY,
  STEPS,
  TRACKER,
} from "./home-content";
import {
  COLUMNS,
  INSET,
  PANEL,
  PANEL_PADDING,
  PART,
  TEXT,
  TITLE,
} from "./home-styles";
import { TemplateApplications } from "./template-applications";
import { TemplateCard } from "./template-card";

// The parts of the home page between the introduction and the price
// (openspec change 261223-1353, design.md §2).

const BEAN_SHAPES = [
  "rounded-[58%_42%_46%_54%/52%_60%_40%_48%]",
  "rounded-[44%_56%_58%_42%/58%_46%_54%_42%]",
  "rounded-[52%_48%_40%_60%/46%_56%_44%_54%]",
];

/** The number of a step. The list has the numbers for screen readers. */
function Bean({ step, className }: { step: number; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex flex-none items-center justify-center bg-accent font-semibold text-on-accent ${BEAN_SHAPES[step - 1]} ${className}`}
    >
      {step}
    </span>
  );
}

/** The prints between two steps: down on a phone, to the right on a wide screen. */
function StepTrail() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col items-center gap-1.5 text-accent md:flex-1 md:flex-row md:justify-evenly"
    >
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Paw
          key={i}
          className={`size-4.5 flex-none md:size-5 ${i > 2 ? "hidden lg:block" : ""} ${
            i % 2
              ? "translate-x-1.75 rotate-186 md:translate-x-0 md:-translate-y-2 md:rotate-84"
              : "-translate-x-1.75 rotate-174 md:translate-x-0 md:translate-y-2 md:rotate-96"
          }`}
        />
      ))}
    </div>
  );
}

export function ListPart() {
  return (
    <section className={PART}>
      <div className={`${COLUMNS} ${INSET}`}>
        <div className="flex flex-col gap-4">
          <h2 className={TITLE}>{LIST.title}</h2>
          <p className={TEXT}>{LIST.text}</p>
          <p className="text-sm text-muted">{LIST.note}</p>
        </div>
        <TemplateCard />
      </div>
    </section>
  );
}

export function StepsPart() {
  return (
    <section id="how-it-works" className={`${PART} scroll-mt-6`}>
      <div className={`flex flex-col gap-7 md:gap-8 lg:gap-10 ${INSET}`}>
        <h2 className={TITLE}>{STEPS.title}</h2>
        {/* The role: Safari removes it from a list with no markers. */}
        <ol role="list" className="grid gap-3 md:grid-cols-3 md:gap-0">
          {STEPS.items.map(({ title, text }, i) => (
            <li key={title} className="flex gap-5 md:flex-col">
              <div className="flex w-13 flex-none flex-col items-center gap-3 md:min-h-15 md:w-auto md:flex-row md:gap-2">
                <Bean step={i + 1} className="h-11.5 w-13 md:h-13.25 md:w-15" />
                {i < STEPS.items.length - 1 && <StepTrail />}
              </div>
              <div className="flex flex-col gap-2 pt-2 md:pt-0 md:pr-6 lg:pr-12">
                <h3 className="text-subtitle">{title}</h3>
                <p className={TEXT}>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function BenefitsPart() {
  return (
    <section>
      <Carousel
        label="Benefits of Houndex"
        itemName="benefit"
        items={BENEFITS.items}
      >
        <div className="flex flex-col gap-3">
          <h2 className={TITLE}>{BENEFITS.title}</h2>
          <p className={TEXT}>{BENEFITS.text}</p>
        </div>
      </Carousel>
    </section>
  );
}

export function TrackerPart() {
  return (
    <section className={PART}>
      <div className={`bg-surface-strong ${PANEL} ${PANEL_PADDING} ${COLUMNS}`}>
        <div className="flex flex-col gap-4">
          <h2 className={TITLE}>{TRACKER.title}</h2>
          <p className={TEXT}>{TRACKER.text}</p>
          <ol role="list" className="flex flex-col gap-3">
            {TRACKER.steps.map((text, i) => (
              <li key={text} className="flex items-center gap-3">
                <Bean step={i + 1} className="h-8 w-9" />
                {text}
              </li>
            ))}
          </ol>
          <p className={TEXT}>{TRACKER.control}</p>
        </div>
        <div className="flex flex-col gap-3">
          <TemplateApplications />
          <p className="text-sm text-muted">{TRACKER.note}</p>
        </div>
      </div>
    </section>
  );
}

export function AgentPart() {
  const text = "max-w-136 text-pretty text-on-inverse-muted";
  const message = "max-w-[88%] rounded-card px-5 py-4 text-pretty";
  return (
    <section className={PART}>
      <div
        className={`bg-inverse-surface text-on-inverse ${PANEL} ${PANEL_PADDING} ${COLUMNS}`}
      >
        <div className="flex flex-col gap-4">
          <h2 className={TITLE}>{AGENT.title}</h2>
          <p className={text}>{AGENT.text}</p>
          <p className={text}>{AGENT.privacy}</p>
        </div>
        <figure className="flex flex-col gap-3">
          <figcaption className="text-sm text-on-inverse-muted">
            Example of a chat with your agent
          </figcaption>
          <div
            className={`self-end rounded-br-lg bg-on-inverse text-inverse-surface ${message}`}
          >
            <p className="text-sm">You</p>
            <p>{AGENT.question}</p>
          </div>
          <div
            className={`self-start rounded-bl-lg bg-inverse-surface-raised ${message}`}
          >
            <p className="text-sm text-on-inverse-muted">Your agent</p>
            <p>{AGENT.answer}</p>
          </div>
        </figure>
      </div>
    </section>
  );
}

export function SecurityPart() {
  const card = "flex flex-col gap-2 bg-surface p-6 md:p-7";
  const { openSource } = SECURITY;
  return (
    <section className={`${PART} flex flex-col gap-6 md:gap-7 lg:gap-8`}>
      <h2 className={`${TITLE} ${INSET}`}>{SECURITY.title}</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {SECURITY.items.map(({ title, text }, i) => (
          <div
            key={title}
            className={`${card} ${i % 2 ? "rounded-[36px_48px_32px_44px]" : "rounded-[48px_36px_44px_32px]"}`}
          >
            <h3 className="text-subtitle">{title}</h3>
            <p className={TEXT}>{text}</p>
          </div>
        ))}
        <div className={`${card} rounded-[36px_48px_32px_44px]`}>
          <h3 className="text-subtitle">{openSource.title}</h3>
          <p className={TEXT}>{openSource.text}</p>
          <p>
            <a href={SOURCE_CODE_URL} className={TEXT_LINK}>
              Read the code
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
