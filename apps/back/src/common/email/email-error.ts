/**
 * What the caller can do after a failed send (openspec change 261226-1413, ES4):
 * - `temporary`: send the same message again later.
 * - `quota`: the limit of the plan is used up. The next email fails too.
 * - `refused`: the key, the account or the domain is wrong. A person must repair it.
 * - `message`: the email service refuses only this message.
 */
export type EmailErrorKind = 'temporary' | 'quota' | 'refused' | 'message';

/** A failed send. `detail` has no address, no key and no text of the email (SEC-10.6) (ES6). */
export class EmailError extends Error {
  override name = 'EmailError';

  constructor(
    readonly kind: EmailErrorKind,
    detail: string,
    cause?: unknown,
  ) {
    super(`Email not sent (${kind}): ${detail}`, { cause });
  }
}
