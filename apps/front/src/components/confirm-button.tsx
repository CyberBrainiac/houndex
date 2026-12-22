"use client";

import { useId, useState } from "react";
import { CtaButton } from "./cta-button";
import { TEXT_LINK } from "./styles";

export interface ConfirmButtonProps {
  label: string;
  question: string;
  confirmLabel: string;
  onConfirm: () => void;
  /** True while the action runs: a second click must not start it again. */
  pending?: boolean;
}

/** A button that asks a second time before it acts (openspec change 261222-0653, SP9). */
export function ConfirmButton({
  label,
  question,
  confirmLabel,
  onConfirm,
  pending = false,
}: ConfirmButtonProps) {
  const questionId = useId();
  // "kept": the person closed the question, so the first button gets the focus back.
  const [step, setStep] = useState<"start" | "asked" | "kept">("start");

  if (step !== "asked") {
    return (
      <button
        type="button"
        autoFocus={step === "kept"}
        onClick={() => setStep("asked")}
        className={TEXT_LINK}
      >
        {label}
      </button>
    );
  }
  return (
    <div
      role="group"
      aria-labelledby={questionId}
      className="flex flex-wrap items-center gap-4"
    >
      <p id={questionId}>{question}</p>
      <CtaButton size="compact" disabled={pending} onClick={onConfirm}>
        {confirmLabel}
      </CtaButton>
      <button
        type="button"
        autoFocus
        disabled={pending}
        onClick={() => setStep("kept")}
        className={TEXT_LINK}
      >
        Keep
      </button>
    </div>
  );
}
