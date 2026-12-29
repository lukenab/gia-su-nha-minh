import mongoose from "mongoose";
import assert from "node:assert/strict";
import test from "node:test";

import { TutorApplication } from "../src/features/tutor-applications/server/model.ts";
import {
  begin,
  comeBack,
  cookiesOf,
  locationOf,
} from "./support/google-browser.ts";
import { startTestApp } from "./support/next-server.ts";

test(
  "a tutor account: issued by the team, activated, never an administrator",
  { timeout: 90_000 },
  async () => {
    const app = await startTestApp({ google: true });
    try {
      const db = await mongoose.createConnection(app.mongoUri).asPromise();
      const Tutor = db.model(
        TutorApplication.modelName,
        TutorApplication.schema,
      );
      const makeTutor = async (code: string, email: string) =>
        String(
          (
            await Tutor.create({
              referenceCode: code,
              fullName: `Gia sư ${code}`,
              phone: "0900000000",
              email,
              preferredChannel: "zalo",
              teachingAreas: ["ielts"],
              learnerLevels: ["basic"],
              experience: "one_to_two",
              format: "online",
              availabilitySlots: ["weekday_evening"],
              consentAt: new Date(),
              status: "ELIGIBLE",
            })
          )._id,
        );
      const one = await makeTutor("T-1", "one@example.com");
      const two = await makeTutor("T-2", "two@example.com");
      await db.close();

      const { cookie: admin } = await app.login();
      const post = (path: string, body: unknown, cookie = "") =>
        fetch(app.base + path, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: app.base,
            Cookie: cookie,
          },
          body: JSON.stringify(body),
        });
      const page = async (path: string, cookie = "") => {
        const response = await fetch(app.base + path, {
          headers: { Cookie: cookie },
          redirect: "manual",
        });
        return { response, html: await response.text() };
      };

      const invite = async (id: string, email: string) => {
        const path = `/api/admin/tutors/${id}/account`;
        assert.equal((await post(path, { email })).status, 401);
        const issued = await post(path, { email }, admin);
        assert.equal(issued.status, 200);
        // Email is not configured here, so the page offers the link to copy.
        const { html } = await page(`/admin/tutors/${id}`, admin);
        assert.match(html, /Chưa gửi được email/);
        const token = /activate\?token=([a-f0-9]{64})/.exec(html)?.[1];
        assert.ok(token);
        return token;
      };

      // With a password.
      const token = await invite(one, "one@example.com");
      const activation = await page(`/activate?token=${token}`);
      assert.match(activation.html, /Kích hoạt tài khoản/);
      assert.match(activation.html, /one@example\.com/);
      assert.match(activation.html, /noindex/);
      assert.match(activation.html, /no-referrer/);
      const password = "cầu Ninh Kiều lúc 7 giờ";
      const activated = await post("/api/auth/activate", { token, password });
      assert.equal(activated.status, 200);
      assert.match(activated.headers.getSetCookie()[0]!, /HttpOnly/i);
      const member = cookiesOf(activated);
      assert.match(member, /^gsnm_account=/);
      assert.equal(
        (await post("/api/auth/activate", { token, password })).status,
        400,
      );
      assert.match(
        (await page(`/activate?token=${token}`)).html,
        /Liên kết không còn hiệu lực/,
      );
      const own = (await page("/account", member)).html;
      assert.match(own, /Hồ sơ gia sư của bạn/);
      assert.match(own, /Gia sư T-1/);
      assert.doesNotMatch(own, /T-2/);

      // The tutor's own choices; other kinds of session are refused.
      const change = (cookie: string, origin = app.base) =>
        fetch(`${app.base}/api/account/tutor`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Origin: origin,
            Cookie: cookie,
          },
          body: JSON.stringify({ accepting: true, expected: false }),
        });
      assert.equal((await change("")).status, 401);
      assert.equal((await change(admin)).status, 401);
      assert.equal((await change(member, "https://evil.example")).status, 403);
      assert.equal((await change(member)).status, 200);
      assert.equal((await change(member)).status, 409);
      assert.match(
        (await page(`/admin/tutors/${one}`, admin)).html,
        /Nhận người học: Tạm dừng → Đang nhận/,
      );
      assert.equal(
        new URL(locationOf((await page("/account")).response), app.base)
          .pathname,
        "/login",
      );

      // The same form signs this person in, but never as an administrator.
      const signedIn = await app.login("one@example.com", password);
      assert.equal((await signedIn.response.json()).next, "/account");
      const value = signedIn.cookie.split("=")[1];
      for (const cookie of [signedIn.cookie, `gsnm_admin=${value}`]) {
        const { response } = await page("/admin/tutors", cookie);
        assert.match(locationOf(response), /\/login/);
        const refused = await post(
          `/api/admin/tutors/${two}/account`,
          { email: "two@example.com" },
          cookie,
        );
        assert.equal(refused.status, 401);
      }
      const adminValue = admin.split("=")[1];
      assert.equal(
        (await page("/account", `gsnm_account=${adminValue}`)).response.status,
        307,
      );

      // With Google: only the invited address activates the account.
      const second = await invite(two, "two@example.com");
      const wrong = await comeBack(app, await begin(app, { invite: second }), {
        email: "one@example.com",
      });
      assert.equal(
        locationOf(wrong),
        `${app.base}/activate?token=${second}&error=wrong_email`,
      );
      assert.match(
        (await page(`/activate?token=${second}&error=wrong_email`)).html,
        /chọn đúng tài khoản Google/,
      );
      const early = await comeBack(app, await begin(app), {
        email: "two@example.com",
      });
      assert.match(locationOf(early), /\/login\?error=not_activated/);
      for (const query of [{ invite: second }, {}]) {
        const back = await comeBack(app, await begin(app, query), {
          email: "Two@example.com",
        });
        assert.equal(locationOf(back), `${app.base}/account`);
        assert.match(cookiesOf(back), /gsnm_account=[a-f0-9]{24}\./);
        assert.doesNotMatch(cookiesOf(back), /gsnm_admin=/);
      }
      assert.match(
        (await page(`/admin/tutors/${two}`, admin)).html,
        /Đã kích hoạt/,
      );
    } finally {
      await app.stop();
    }
  },
);
