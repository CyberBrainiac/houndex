"use client";

import { formatKyivDate, formatKyivDateTime } from "@repo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ConfirmButton } from "@/components/confirm-button";
import { DemoNotice } from "@/components/demo-notice";
import { ErrorBlock } from "@/components/error-block";
import { CARD, MUTED } from "@/components/styles";
import { getErrorMessage } from "@/lib/errors";
import {
  listAgentTokens,
  MAX_AGENT_TOKENS,
  revokeAgentToken,
  type AgentToken,
} from "./agent-tokens.api";
import { NewAgentToken } from "./new-agent-token";

function AgentTokenItem({ item }: { item: AgentToken }) {
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => revokeAgentToken(item.id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["agent-tokens"] }),
  });
  return (
    <li className={CARD}>
      <p className="wrap-anywhere">{item.name}</p>
      <div className={MUTED}>
        <p>Created: {formatKyivDate(item.createdAt)}</p>
        <p>
          {item.lastUsedAt
            ? `Last used: ${formatKyivDateTime(item.lastUsedAt)}`
            : "Not used yet"}
        </p>
      </div>
      <ConfirmButton
        label="Revoke"
        question="Revoke this token? The agent then loses the access."
        confirmLabel="Revoke"
        pending={isPending}
        onConfirm={() => mutate()}
      />
      {error && <p role="alert">{getErrorMessage(error)}</p>}
    </li>
  );
}

/** The tokens of the AI agents (openspec change 261222-0657, SG5-SG8). */
export function AgentTokens() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["agent-tokens"],
    queryFn: ({ signal }) => listAgentTokens({ signal }),
  });
  return (
    <>
      <DemoNotice>
        Demo data: Houndex does not save the changes on this page yet.
      </DemoNotice>
      <p>
        An AI agent uses a token to read your vacancies. It cannot change them.
        Give a token only to an agent that you trust.
      </p>
      {isPending && <p>Loading…</p>}
      {error && <ErrorBlock error={error} onRetry={() => refetch()} />}
      {data && (
        <>
          {data.length === 0 ? (
            <p>You have no tokens.</p>
          ) : (
            <ul className="flex w-full flex-col gap-4">
              {data.map((item) => (
                <AgentTokenItem key={item.id} item={item} />
              ))}
            </ul>
          )}
          <NewAgentToken atLimit={data.length >= MAX_AGENT_TOKENS} />
        </>
      )}
    </>
  );
}
