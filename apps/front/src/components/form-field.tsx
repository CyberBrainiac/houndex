import { useId, type ReactNode } from "react";
import { MUTED } from "./styles";

/** The attributes that connect a field with its label, help and error. */
interface FieldAttributes {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

export interface FormFieldProps {
  label: string;
  help?: string;
  /** The text of a problem of this field (docs/frontend-error-handling.md §5.1). */
  error?: string;
  /** Renders the field with the attributes. */
  children: (attributes: FieldAttributes) => ReactNode;
}

/** The label, the help and the error of one field (openspec change 261222-0653, SP7). */
export function FormField({ label, help, error, children }: FormFieldProps) {
  const id = useId();
  const describedBy = [help && `${id}-help`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={id}>{label}</label>
      {help && (
        <p id={`${id}-help`} className={MUTED}>
          {help}
        </p>
      )}
      {children({
        id,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {error && (
        <p id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
