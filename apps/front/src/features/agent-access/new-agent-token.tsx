"use client";

import { collapseSpaces } from "@repo/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { CtaButton } from "@/components/cta-button";
import { FormField } from "@/components/form-field";
import { CARD, FIELD, TEXT_LINK } from "@/components/styles";
import { getErrorMessage, reportClientError } from "@/lib/errors";
import { createAgentToken, TOKEN_LIMIT_TEXT } from "./agent-tokens.api";

const MAX_NAME_LENGTH = 50;

/** The text of a new token. The page shows it one time. */
function TokenResult({
  token,
  onClose,
}: {
  token: string;
  onClose: () => void;
}) {
  const [message, setMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(token);
      setMessage("The token is copied.");
    } catch (error) {
      setMessage("Cannot copy. Select the text and copy it.");
      reportClientError(error, "handled");
    }
  }

  return (
    <div className={CARD}>
      <p role="status">Copy the token now. Houndex does not show it again.</p>
      <code className="font-mono wrap-anywhere">{token}</code>
      <div className="flex flex-wrap items-center gap-4">
        <CtaButton size="compact" onClick={copy}>
          Copy
        </CtaButton>
        <button type="button" onClick={onClose} className={TEXT_LINK}>
          Close
        </button>
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  );
}

/** The form of a new token, or the text of the limit (openspec change 261222-0657, SG5, SG6). */
export function NewAgentToken({ atLimit }: { atLimit: boolean }) {
  const queryClient = useQueryClient();
  // No useMutation: React Query keeps the result of a mutation in its cache, and the token must
  // stay only in this state (SG5).
  const [token, setToken] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [nameError, setNameError] = useState<string>();
  const [error, setError] = useState<unknown>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get("name");
    const name = collapseSpaces(String(text)).trim();
    setError(null);
    if (name.length < 1 || name.length > MAX_NAME_LENGTH) {
      setNameError(`Write a name of 1 to ${MAX_NAME_LENGTH} characters.`);
      return;
    }
    setNameError(undefined);
    setPending(true);
    try {
      setToken((await createAgentToken(name)).token);
      await queryClient.invalidateQueries({ queryKey: ["agent-tokens"] });
    } catch (caught) {
      setError(caught);
      reportClientError(caught, "handled");
    } finally {
      setPending(false);
    }
  }

  if (token)
    return <TokenResult token={token} onClose={() => setToken(null)} />;
  if (atLimit) return <p>{TOKEN_LIMIT_TEXT}</p>;
  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex w-full flex-col items-start gap-4"
    >
      <FormField label="Token name" error={nameError}>
        {(field) => (
          <input {...field} name="name" autoComplete="off" className={FIELD} />
        )}
      </FormField>
      {error != null && <p role="alert">{getErrorMessage(error)}</p>}
      <CtaButton type="submit" disabled={pending}>
        Create a token
      </CtaButton>
    </form>
  );
}
