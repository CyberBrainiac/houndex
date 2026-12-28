import {
  parseUnsubscribeToken,
  unsubscribe,
} from "@/features/unsubscribe/unsubscribe.api";
import { ApiError } from "@/lib/api";
import { paths } from "@/lib/routes";

// The one-click unsubscribe of the mail services, RFC 8058 (openspec change 261226-1416, UN4).
// The request comes from another site with a form body: the exception of SEC-01.14. The right
// comes from the token. This file must not read a cookie or the body.

function tokenOf(request: Request): string | null {
  return parseUnsubscribeToken(new URL(request.url).searchParams.get("token"));
}

export async function POST(request: Request): Promise<Response> {
  const token = tokenOf(request);
  if (!token) return new Response(null, { status: 404 });
  try {
    await unsubscribe(token);
  } catch (error) {
    // The API layer wrote the log entry. With 503, the mail service can send it again.
    const isUnknown = error instanceof ApiError && error.status === 404;
    return new Response(null, { status: isUnknown ? 404 : 503 });
  }
  return new Response(null, { status: 200 });
}

/** Some programs open the address of the header as a link: a `GET` changes nothing (SEC-01.10). */
export function GET(request: Request): Response {
  const token = tokenOf(request);
  const query = token ? `?token=${token}` : "";
  return new Response(null, {
    status: 303,
    headers: { Location: `${paths.unsubscribe}${query}` },
  });
}
