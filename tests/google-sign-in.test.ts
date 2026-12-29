import assert from "node:assert/strict";
import test from "node:test";

import {
  begin,
  comeBack,
  cookiesOf,
  locationOf,
} from "./support/google-browser.ts";
import { startTestApp } from "./support/next-server.ts";

test(
  "Google sign-in only opens a session for emails with access",
  { timeout: 90_000 },
  async () => {
    const app = await startTestApp({ google: true });
    try {
      const login = await (await fetch(`${app.base}/login`)).text();
      assert.match(login, /Tiếp tục với Google/);

      const attempt = await begin(app, { next: "/admin/settings?tab=account" });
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
      const stranger = await begin(app, { next: "/admin/tutors" });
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
      const outside = await begin(app, { next: "https://evil.example" });
      assert.equal(
        locationOf(await comeBack(app, outside, tra)),
        `${app.base}/admin`,
      );
    } finally {
      await app.stop();
    }
  },
);
