"use client";

import { useState, type FormEvent } from "react";
import { CtaButton } from "@/components/cta-button";
import { FormField } from "@/components/form-field";
import { FIELD } from "@/components/styles";
import { getErrorMessage } from "@/lib/errors";
import {
  parseSearchRequestForm,
  type SearchRequestErrors,
  type SearchRequestFields,
} from "./search-request";

export interface SearchRequestFormProps {
  /** The first values of the fields. */
  initial?: SearchRequestFields;
  onSave: (fields: SearchRequestFields) => void;
  pending: boolean;
  /** The error of the last save, or `null`. */
  error: unknown;
}

/** The one form of the new page and the edit page (openspec change 261222-0653, SP7, SP10). */
export function SearchRequestForm({
  initial,
  onSave,
  pending,
  error,
}: SearchRequestFormProps) {
  const [errors, setErrors] = useState<SearchRequestErrors>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    // The fields keep their values: the browser does not send the form.
    event.preventDefault();
    const result = parseSearchRequestForm(new FormData(event.currentTarget));
    if ("errors" in result) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSave(result.data);
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex w-full flex-col items-start gap-6"
    >
      <FormField
        label="Keywords"
        help="Write one keyword on each line, 10 at most. Houndex finds the vacancies with one of them."
        error={errors.keywords}
      >
        {(field) => (
          <textarea
            {...field}
            name="keywords"
            rows={4}
            defaultValue={initial?.keywords.join("\n")}
            className={FIELD}
          />
        )}
      </FormField>
      <FormField
        label="Excluded words"
        help="Write one word on each line. Houndex hides a vacancy with one of them in the title."
        error={errors.excludeWords}
      >
        {(field) => (
          <textarea
            {...field}
            name="excludeWords"
            rows={4}
            defaultValue={initial?.excludeWords.join("\n")}
            className={FIELD}
          />
        )}
      </FormField>
      <FormField
        label="Minimum salary, USD"
        help="Houndex then hides the vacancies with no salary."
        error={errors.minSalaryUsd}
      >
        {(field) => (
          <input
            {...field}
            name="minSalaryUsd"
            inputMode="numeric"
            defaultValue={initial?.minSalaryUsd ?? ""}
            className={FIELD}
          />
        )}
      </FormField>
      {error != null && <p role="alert">{getErrorMessage(error)}</p>}
      <CtaButton type="submit" disabled={pending}>
        Save
      </CtaButton>
    </form>
  );
}
