"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { CtaButton } from "@/components/cta-button";
import { TEXT_LINK } from "@/components/styles";
import { ApiError } from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";
import { paths } from "@/lib/routes";
import { unsubscribe } from "./unsubscribe.api";

function SettingsLink() {
  return (
    <Link href={paths.notifications} className={TEXT_LINK}>
      settings
    </Link>
  );
}

function WrongLink() {
  return (
    <p role="alert">
      This link does not work. Turn off the email digest in the <SettingsLink />
      .
    </p>
  );
}

/**
 * Only the button turns the digest off: programs of mail services open each link of an email
 * (openspec change 261226-1416, UN3). `token` is `null` for an address with a wrong token.
 */
export function UnsubscribeForm({ token }: { token: string | null }) {
  const { mutate, isPending, isSuccess, error } = useMutation({
    mutationFn: unsubscribe,
  });
  // 404: the account does not exist now, so its digests do not exist.
  if (!token || (error instanceof ApiError && error.status === 404)) {
    return <WrongLink />;
  }
  if (isSuccess) {
    return (
      <p role="status">
        The email digest is off. You can turn it on again in the{" "}
        <SettingsLink />.
      </p>
    );
  }
  return (
    <>
      <p>Houndex then sends no more digests to your email.</p>
      {error && <p role="alert">{getErrorMessage(error)}</p>}
      <CtaButton disabled={isPending} onClick={() => mutate(token)}>
        Turn off the email digest
      </CtaButton>
    </>
  );
}
