"use client";

import type { FormEvent, ReactNode } from "react";
import { CtaButton } from "@/components/cta-button";
import { PawTrail } from "@/components/paw-trail";
import { getErrorMessage } from "@/lib/errors";

/** A label with a checkbox or a radio button. */
export const CHOICE = "flex items-center gap-2";
/** The checkbox or the radio button. */
export const MARK = "size-4 accent-action";

interface SettingsFormProps {
  /** The text of the button. */
  action: string;
  onSave: (form: FormData) => void;
  /** The mutation that saves the form. */
  save: {
    reset: () => void;
    isPending: boolean;
    isSuccess: boolean;
    error: unknown;
  };
  children: ReactNode;
}

/** The form of one part of the page: the button, the error and the message of a save. */
export function SettingsForm({
  action,
  onSave,
  save,
  children,
}: SettingsFormProps) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(new FormData(event.currentTarget));
  }

  return (
    <form
      onSubmit={submit}
      // A new choice is not saved yet: the message of the last save goes away.
      onChange={() => save.reset()}
      className="flex w-full flex-col items-start gap-6"
    >
      {children}
      {save.error != null && <p role="alert">{getErrorMessage(save.error)}</p>}
      <CtaButton type="submit" disabled={save.isPending}>
        {action}
      </CtaButton>
      {save.isSuccess && (
        <div className="flex flex-col items-center gap-3">
          <PawTrail play />
          <p role="status">The settings are saved.</p>
        </div>
      )}
    </form>
  );
}
