import assert from "node:assert/strict";
import test from "node:test";

import { startTestApp } from "./support/next-server.ts";

type App = Awaited<ReturnType<typeof startTestApp>>;

const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0]!)
    .join("; ");
const locationOf = (response: Response) =>
  response.headers.get("location") ?? "";

/** Presses the Google button; returns what Google and the browser receive. */
async function begin(app: App, next = "/admin") {
  const response = await fetch(
    `${app.base}/api/auth/google?next=${encodeURIComponent(next)}`,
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
function comeBack(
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

test(
  "Google sign-in only opens a session for emails with access",
  { timeout: 90_000 },
  async () => {
    const app = await startTestApp({ google: true });
    try {
      const login = await (await fetch(`${app.base}/login`)).text();
      assert.match(login, /Tiếp tục với Google/);

      const attempt = await begin(app, "/admin/settings?tab=account");
      assert.equal(attempt.google.origin, "https://accounts.google.com");
      assert.equal(
        attempt.google.searchParams.get("redirect_uri"),
        `${app.base}/api/auth/google/callback`,
      );
      for (const cookie of attempt.raw) {
        assert.match(cookie, /HttpOnly/i);
        assert.match(cookie, /Path=\/api\/auth/);
      }

      // An allowed person without a password account gets in and to their page.
      const signedIn = await comeBack(app, attempt, {
        email: "Luke@Example.com",
        name: "Luke",
      });
      assert.equal(
        locationOf(signedIn),
        `${app.base}/admin/settings?tab=account`,
      );
      const session = signedIn.headers
        .getSetCookie()
        .find((cookie) => cookie.startsWith("gsnm_admin="))!;
      assert.ok(session);
      const page = await fetch(`${app.base}/admin/settings?tab=account`, {
        headers: { Cookie: session.split(";")[0]! },
      });
      assert.equal(page.status, 200);
      const html = await page.text();
      assert.match(html, /luke@example\.com/);
      assert.match(html, /Tài khoản Google/);
      assert.doesNotMatch(html, /Đổi mật khẩu/);

      // Everything else goes back to the sign-in page without a session.
      const refused = async (response: Response, error: string) => {
        assert.equal(
          new URL(locationOf(response)).searchParams.get("error"),
          error,
        );
        assert.equal(new URL(locationOf(response)).pathname, "/login");
        assert.doesNotMatch(cookiesOf(response), /gsnm_admin=/);
      };
      const tra = { email: "tra@example.com", name: "Trà" };
      const stranger = await begin(app, "/admin/tutors");
      const strangerBack = await comeBack(app, stranger, {
        email: "stranger@example.com",
      });
      await refused(strangerBack, "not_allowed");
      assert.match(locationOf(strangerBack), /next=%2Fadmin%2Ftutors/);
      for (const [account, changes] of [
        [{ ...tra, email_verified: false }, {}],
        [{ ...tra, nonce: "another" }, {}],
        [{ ...tra, aud: "another-client" }, {}],
        [tra, { state: "forged" }],
        [tra, { state: "ế".repeat(43) }],
        [tra, { cookie: "" }],
        [tra, { code: "refused" }],
        [tra, { code: "" }],
      ] as const)
        await refused(
          await comeBack(app, await begin(app), account, changes),
          "google_failed",
        );
      const cancelled = await begin(app);
      await refused(
        await fetch(
          `${app.base}/api/auth/google/callback?error=access_denied&state=${cancelled.state}`,
          { redirect: "manual", headers: { Cookie: cancelled.cookie } },
        ),
        "google_cancelled",
      );
      // A page outside the admin area is never used as the destination.
      const outside = await begin(app, "https://evil.example");
      assert.equal(
        locationOf(await comeBack(app, outside, tra)),
        `${app.base}/admin`,
      );
    } finally {
      await app.stop();
    }
  },
);
