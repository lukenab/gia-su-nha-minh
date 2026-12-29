/* The browser side of a Google sign-in, against the fake Google server. */
import assert from "node:assert/strict";

import type { startTestApp } from "./next-server.ts";

export type App = Awaited<ReturnType<typeof startTestApp>>;

export const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0]!)
    .join("; ");
export const locationOf = (response: Response) =>
  response.headers.get("location") ?? "";

/** Presses the Google button; returns what Google and the browser receive. */
export async function begin(
  app: App,
  query: { next?: string; invite?: string } = {},
) {
  const response = await fetch(
    `${app.base}/api/auth/google?${new URLSearchParams(query)}`,
    { redirect: "manual" },
  );
  assert.equal(response.status, 307);
  const google = new URL(locationOf(response));
  return {
    google,
    cookie: cookiesOf(response),
    raw: response.headers.getSetCookie(),
    state: google.searchParams.get("state")!,
    nonce: google.searchParams.get("nonce")!,
  };
}

/** Google sends the browser back with this account. */
export function comeBack(
  app: App,
  attempt: Awaited<ReturnType<typeof begin>>,
  account: Record<string, unknown>,
  changes: { state?: string; cookie?: string; code?: string } = {},
) {
  const claims = {
    iss: "https://accounts.google.com",
    aud: "test-client",
    exp: Math.floor(Date.now() / 1000) + 300,
    nonce: attempt.nonce,
    email_verified: true,
    ...account,
  };
  const query = new URLSearchParams({
    state: changes.state ?? attempt.state,
    code:
      changes.code ?? Buffer.from(JSON.stringify(claims)).toString("base64url"),
  });
  return fetch(`${app.base}/api/auth/google/callback?${query}`, {
    redirect: "manual",
    headers: { Cookie: changes.cookie ?? attempt.cookie },
  });
}
