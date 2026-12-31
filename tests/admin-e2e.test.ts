import mongoose from "mongoose";
import assert from "node:assert/strict";
import test from "node:test";

import { LearnerRequest } from "../src/features/learner-requests/server/model.ts";
import { TutorApplication } from "../src/features/tutor-applications/server/model.ts";
import { startTestApp } from "./support/next-server.ts";

const json = { "Content-Type": "application/json" };
const ID = "a".repeat(24);

test(
  "admin API rejects anonymous calls and records the operator's changes",
  { timeout: 90_000 },
  async () => {
    const app = await startTestApp();
    try {
      // Nothing is readable or writable without a session.
      const writes: [string, string, unknown][] = [
        [
          "PATCH",
          `/api/admin/requests/${ID}/status`,
          { from: "NEW", to: "CONTACTED" },
        ],
        ["PATCH", `/api/admin/requests/${ID}/note`, { note: "x" }],
        [
          "PATCH",
          "/api/admin/requests/assignment",
          { email: "", items: [{ id: ID, expected: "" }] },
        ],
        [
          "PATCH",
          `/api/admin/tutors/${ID}/status`,
          { from: "NEW", to: "REVIEWING" },
        ],
        [
          "PATCH",
          `/api/admin/tutors/${ID}/review`,
          { check: "identity", reviewed: true, note: "ok ok" },
        ],
        ["PATCH", `/api/admin/tutors/${ID}/note`, { note: "x" }],
        ["POST", "/api/admin/connections", { requestId: ID, tutorId: ID }],
        ["POST", "/api/admin/classes", {}],
        ["POST", "/api/admin/classes/timetable", {}],
        ["POST", `/api/admin/classes/${ID}/end`, { revision: 0, reason: "x" }],
        ["POST", "/api/admin/holidays", {}],
        ["DELETE", `/api/admin/holidays/${ID}`, {}],
        [
          "PATCH",
          `/api/admin/connections/${ID}/status`,
          { from: "REVIEWING", to: "INTRODUCED" },
        ],
        [
          "PATCH",
          "/api/admin/settings",
          { responseHours: 24, feeAmount: 50000, revision: 0 },
        ],
      ];
      for (const [method, path, body] of writes) {
        const response = await fetch(`${app.base}${path}`, {
          method,
          headers: json,
          body: JSON.stringify(body),
        });
        assert.equal(response.status, 401, `${method} ${path}`);
      }
      for (const path of [
        "/admin",
        "/admin/reports",
        "/admin/requests",
        "/admin/tutors",
        "/admin/connections",
        `/admin/requests/${ID}`,
        `/admin/requests/${ID}/match`,
        `/admin/tutors/${ID}`,
        `/admin/connections/${ID}`,
        "/admin/classes",
        `/admin/classes/${ID}`,
      ]) {
        const response = await fetch(`${app.base}${path}`, {
          redirect: "manual",
        });
        assert.equal(response.status, 307, path);
        assert.match(response.headers.get("location") ?? "", /^\/login/);
      }

      // Wrong passwords and people outside the allow-list get the same answer.
      for (const [email, secret] of [
        ["tra@example.com", "wrong-password"],
        ["someone@example.com", app.password],
      ]) {
        const denied = await app.login(email, secret);
        assert.equal(denied.response.status, 401);
      }
      // The development password route does not exist in production builds.
      const local = await fetch(`${app.base}/api/admin/local-login`, {
        method: "POST",
        headers: json,
        body: JSON.stringify({ password: app.password }),
      });
      assert.equal(local.status, 404);
      // Asking for a reset link never reveals whether the email is on the team.
      for (const email of ["tra@example.com", "stranger@example.com"]) {
        const forgot = await fetch(`${app.base}/api/auth/password/forgot`, {
          method: "POST",
          headers: json,
          body: JSON.stringify({ email }),
        });
        assert.ok([200, 503].includes(forgot.status));
      }

      // Addresses from before the sign-in pages were shared keep their query.
      for (const path of ["login", "forgot-password", "reset-password"]) {
        const moved = await fetch(`${app.base}/admin/${path}?token=x`, {
          redirect: "manual",
        });
        assert.equal(moved.status, 307, path);
        assert.equal(moved.headers.get("location"), `/${path}?token=x`);
      }

      // Signed-out pages follow the language chosen in the admin area.
      for (const [path, vi, en] of [
        ["login", "Đăng nhập", "Sign in"],
        ["forgot-password", "Quên mật khẩu", "Forgot password"],
        ["reset-password?token=x", "Liên kết không còn hiệu lực", "This link"],
      ] as const)
        for (const [lang, title] of [
          ["vi", vi],
          ["en", en],
        ] as const) {
          const shown = await fetch(`${app.base}/${path}`, {
            headers: { Cookie: `gsnm-admin-lang=${lang}` },
          });
          const html = await shown.text();
          assert.equal(html.match(/<h1/g)?.length, 1, path);
          assert.match(html, new RegExp(`<h1[^>]*>${title}`), path);
        }

      const { response, cookie } = await app.login();
      assert.equal(response.status, 200);
      const auth = { ...json, Cookie: cookie };

      await mongoose.connect(app.mongoUri);
      const request = await LearnerRequest.create({
        referenceCode: "GSNM-20261021-AAAAAAAA",
        fullName: "Nguyễn An Bình",
        goal: "ielts",
        currentLevel: "basic",
        format: "online",
        availability: "Tối",
        availabilitySlots: ["weekday_evening"],
        consentAt: new Date(),
      });
      const tutor = await TutorApplication.create({
        referenceCode: "GSNM-GS-20261021-BBBBBBBB",
        fullName: "Trần Minh Thư",
        preferredChannel: "zalo",
        phone: "0901234567",
        teachingAreas: ["ielts"],
        learnerLevels: ["basic"],
        experience: "one_to_two",
        experienceNote: "Hai năm dạy IELTS.",
        format: "online",
        availabilitySlots: ["weekday_evening"],
        consentAt: new Date(),
      });
      const requestId = String(request._id);
      const tutorId = String(tutor._id);

      // Dashboard shows the request as not yet contacted.
      const dashboard = await (
        await fetch(`${app.base}/admin`, { headers: { Cookie: cookie } })
      ).text();
      assert.ok(dashboard.includes(`/admin/requests/${requestId}`));
      assert.ok(dashboard.includes("Thanh Trà"));

      // Invalid and stale writes are refused with clear errors.
      const invalid = await fetch(
        `${app.base}/api/admin/requests/${requestId}/status`,
        {
          method: "PATCH",
          headers: auth,
          body: JSON.stringify({ from: "NEW", to: "BOGUS" }),
        },
      );
      assert.equal(invalid.status, 400);
      const wrongOrigin = await fetch(
        `${app.base}/api/admin/requests/${requestId}/status`,
        {
          method: "PATCH",
          headers: { ...auth, Origin: "https://evil.example" },
          body: JSON.stringify({ from: "NEW", to: "CONTACTED", note: "" }),
        },
      );
      assert.equal(wrongOrigin.status, 403);

      const contacted = await fetch(
        `${app.base}/api/admin/requests/${requestId}/status`,
        {
          method: "PATCH",
          headers: auth,
          body: JSON.stringify({
            from: "NEW",
            to: "CONTACTED",
            note: "Gọi qua Zalo",
          }),
        },
      );
      assert.equal(contacted.status, 200);
      const again = await fetch(
        `${app.base}/api/admin/requests/${requestId}/status`,
        {
          method: "PATCH",
          headers: auth,
          body: JSON.stringify({ from: "NEW", to: "CONTACTED", note: "" }),
        },
      );
      assert.equal(again.status, 409);

      const saved = await LearnerRequest.findById(requestId).lean();
      assert.equal(saved?.status, "CONTACTED");
      assert.equal(saved?.statusHistory[0]?.by, "Thanh Trà");
      assert.ok(saved?.contactedAt);

      // Tutor: review, approve, then connect.
      const patch = (path: string, body: unknown) =>
        fetch(`${app.base}${path}`, {
          method: "PATCH",
          headers: auth,
          body: JSON.stringify(body),
        });
      assert.equal(
        (
          await patch(`/api/admin/tutors/${tutorId}/status`, {
            from: "NEW",
            to: "REVIEWING",
          })
        ).status,
        200,
      );
      for (const check of ["identity", "certificates", "experience"]) {
        assert.equal(
          (
            await patch(`/api/admin/tutors/${tutorId}/review`, {
              check,
              reviewed: true,
              note: "Đã đối chiếu",
            })
          ).status,
          200,
        );
      }
      assert.equal(
        (
          await patch(`/api/admin/tutors/${tutorId}/status`, {
            from: "REVIEWING",
            to: "ELIGIBLE",
          })
        ).status,
        200,
      );

      assert.equal(
        (
          await patch(`/api/admin/tutors/${tutorId}/availability`, {
            accepting: true,
            expected: false,
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await patch(`/api/admin/requests/${requestId}/assignment`, {
            email: "tra@example.com",
            expected: "",
          })
        ).status,
        200,
      );
      const several = {
        email: "",
        items: [{ id: requestId, expected: "tra@example.com" }],
      };
      const unassigned = await patch("/api/admin/requests/assignment", several);
      assert.deepEqual(await unassigned.json(), {
        ok: true,
        updated: 1,
        skipped: 0,
      });
      assert.equal(
        (
          await patch("/api/admin/requests/assignment", {
            ...several,
            items: [],
          })
        ).status,
        400,
      );
      const match = await fetch(
        `${app.base}/admin/requests/${requestId}/match`,
        { headers: { Cookie: cookie } },
      );
      assert.equal(match.status, 200);
      assert.ok((await match.text()).includes("Trần Minh Thư"));

      const body = JSON.stringify({ requestId, tutorId, note: "" });
      const [one, two] = await Promise.all([
        fetch(`${app.base}/api/admin/connections`, {
          method: "POST",
          headers: auth,
          body,
        }),
        fetch(`${app.base}/api/admin/connections`, {
          method: "POST",
          headers: auth,
          body,
        }),
      ]);
      assert.deepEqual([one.status, two.status].sort(), [201, 409]);
      const { id: connectionId } = await (
        one.status === 201 ? one : two
      ).json();
      assert.equal(
        (
          await patch(`/api/admin/connections/${connectionId}/status`, {
            from: "REVIEWING",
            to: "INTRODUCED",
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await patch(`/api/admin/connections/${connectionId}/confirmation`, {
            side: "learner",
            revision: 1,
            note: "Đồng ý qua điện thoại",
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await patch(`/api/admin/connections/${connectionId}/confirmation`, {
            side: "tutor",
            revision: 2,
            note: "Đồng ý qua Zalo",
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await patch(`/api/admin/connections/${connectionId}/payment`, {
            action: "receive",
            revision: 3,
            method: "transfer",
            reference: "TEST-001",
            paidOn: new Date().toISOString(),
            note: "Đối soát trong database tạm",
            amount: 50000,
          })
        ).status,
        200,
      );
      for (const kind of ["requests", "tutors", "connections"]) {
        assert.equal(
          (await fetch(`${app.base}/api/admin/export/${kind}`)).status,
          401,
        );
        const exported = await fetch(`${app.base}/api/admin/export/${kind}`, {
          headers: { Cookie: cookie },
        });
        assert.equal(exported.status, 200);
        assert.match(exported.headers.get("content-type") || "", /text\/csv/);
      }
      const picked = (ids: string, kind = "requests") =>
        fetch(`${app.base}/api/admin/export/${kind}?ids=${ids}`, {
          headers: { Cookie: cookie },
        });
      const pickedCsv = await (await picked(requestId)).text();
      assert.equal(pickedCsv.trim().split("\r\n").length, 2);
      assert.equal((await picked("x")).status, 400);
      const tutorCsv = await (await picked(tutorId, "tutors")).text();
      assert.equal(tutorCsv.trim().split("\r\n").length, 2);
      assert.ok(tutorCsv.includes("Đã duyệt"));
      assert.equal((await picked("x", "tutors")).status, 400);
      const connectionCsv = await (
        await picked(connectionId, "connections")
      ).text();
      assert.equal(connectionCsv.trim().split("\r\n").length, 2);
      assert.ok(connectionCsv.includes("Hai bên đồng ý"));
      assert.equal((await picked("x", "connections")).status, 400);
      const receiptCsv = await (
        await fetch(`${app.base}/api/admin/export/connections?payment=PAID`, {
          headers: { Cookie: cookie },
        })
      ).text();
      assert.ok(receiptCsv.includes("PAID") && receiptCsv.includes("50000"));
      // Without Google keys there is no button and the address explains why.
      assert.doesNotMatch(
        await (await fetch(`${app.base}/login`)).text(),
        /Tiếp tục với Google/,
      );
      for (const path of ["google", "google/callback"]) {
        const off = await fetch(`${app.base}/api/auth/${path}`, {
          redirect: "manual",
        });
        assert.equal(
          off.headers.get("location"),
          `${app.base}/login?error=google_unavailable`,
        );
      }
      const detail = await fetch(
        `${app.base}/admin/connections/${connectionId}`,
        { headers: { Cookie: cookie } },
      );
      assert.equal(detail.status, 200);
      assert.equal((await detail.text()).match(/>Đồng ý ngày/g)?.length, 2);

      // Settings: one page in two languages; each group has its own address.
      const page = async (path: string, language = "") => {
        const loaded = await fetch(`${app.base}${path}`, {
          headers: { Cookie: `${cookie}${language}` },
        });
        assert.equal(loaded.status, 200, path);
        // Without scripts: they carry the texts of both languages.
        return (await loaded.text()).replace(/<script[^]*?<\/script>/g, "");
      };
      const english = "; gsnm-admin-lang=en";
      for (const [tab, vi, en] of [
        ["", "Chủ đề", "Theme"],
        ["?tab=workflow", "Hạn liên hệ người học", "Learner contact deadline"],
        ["?tab=notifications", "Sắp quá hạn liên hệ", "Deadline approaching"],
        ["?tab=account", "Tên hiển thị", "Display name"],
      ] as const) {
        const inVietnamese = await page(`/admin/settings${tab}`);
        const inEnglish = await page(`/admin/settings${tab}`, english);
        assert.ok(inVietnamese.includes(vi) && !inVietnamese.includes(en), vi);
        assert.ok(inEnglish.includes(en) && !inEnglish.includes(vi), en);
        for (const html of [inVietnamese, inEnglish])
          assert.equal(html.match(/<h1/g)?.length, 1);
      }
      for (const [path, vi, en] of [
        ["/admin", "Lớp cần chú ý", "Classes to check"],
        ["/admin/reports", "Tiến trình kết nối", "Matching pipeline"],
        ["/admin/reports?view=classes", "Tỷ lệ chuyên cần", "Attendance by"],
      ] as const) {
        const inVietnamese = await page(path);
        const inEnglish = await page(path, english);
        assert.ok(inVietnamese.includes(vi) && !inVietnamese.includes(en), vi);
        assert.ok(inEnglish.includes(en) && !inEnglish.includes(vi), en);
        for (const html of [inVietnamese, inEnglish])
          assert.equal(html.match(/<h1/g)?.length, 1);
      }
      // Choices kept in the browser reach the server with the request.
      const chosen = "; gsnm-admin-range=7d; gsnm-admin-density=compact";
      const reports = await page("/admin/reports", chosen);
      assert.match(reports, /data-density="compact"/);
      assert.match(reports, /<a[^>]*aria-current="true"[^>]*>7 ngày</);
      assert.match(
        await page("/admin/reports?range=90d", chosen),
        /<a[^>]*aria-current="true"[^>]*>90 ngày</,
      );

      const settings = { responseHours: 48, feeAmount: 60000, revision: 0 };
      assert.equal((await patch("/api/admin/settings", settings)).status, 200);
      assert.equal((await patch("/api/admin/settings", settings)).status, 409);
      const workflow = await page("/admin/settings?tab=workflow");
      assert.ok(workflow.includes('value="60.000"'));
      assert.ok(workflow.includes("Thay đổi gần nhất: Thanh Trà"));

      for (const [path, vi, en] of [
        ["requests", "Mọi mục tiêu", "Any goal"],
        [`requests/${requestId}`, "Nhu cầu học", "Learning needs"],
        [
          `requests/${requestId}?tab=tutors`,
          "Gia sư đã đề xuất",
          "Proposed tutors",
        ],
        [
          `requests/${requestId}?tab=activity`,
          "Tiếp nhận yêu cầu",
          "Request received",
        ],
        [
          `requests/${requestId}/match`,
          "Nhu cầu của người học",
          "Learner needs",
        ],
        ["tutors", "Mọi nội dung", "Any content"],
        [`tutors/${tutorId}`, "Học vấn và chứng chỉ", "Education and cert"],
        [`tutors/${tutorId}?tab=review`, "Xác minh hồ sơ", "Profile review"],
        [
          `tutors/${tutorId}?tab=activity`,
          "Kết nối với người học",
          "Connections with learners",
        ],
        ["connections", "Phí kết nối", "Connection fee"],
        [`connections/${connectionId}`, "Đối chiếu nhu cầu", "Needs compared"],
        [
          `connections/${connectionId}?tab=activity`,
          "Đã thu phí 50.000đ",
          "Received 50,000 VND",
        ],
      ] as const) {
        const inVietnamese = await page(`/admin/${path}`);
        const inEnglish = await page(`/admin/${path}`, english);
        assert.ok(inVietnamese.includes(vi) && !inVietnamese.includes(en), vi);
        assert.ok(inEnglish.includes(en) && !inEnglish.includes(vi), en);
        for (const html of [inVietnamese, inEnglish])
          assert.equal(html.match(/<h1/g)?.length, 1, path);
      }

      // Settings that cannot be read only break their own group.
      await mongoose.connection
        .collection("admin_settings")
        .updateOne({}, { $set: { responseHours: 5 } });
      assert.ok(
        (await page("/admin/settings?tab=workflow")).includes(
          "Không thể tải cài đặt quy trình",
        ),
      );
      assert.ok((await page("/admin/settings?tab=account")).includes("Email"));

      const profile = (headers: Record<string, string>) =>
        fetch(`${app.base}/admin/profile`, { headers, redirect: "manual" });
      // Streamed behind loading.tsx, so Next redirects with a meta tag.
      assert.match(
        await (await profile({ Cookie: cookie })).text(),
        /http-equiv="refresh" content="[^"]*\/admin\/settings\?tab=account"/,
      );
      assert.match(
        (await profile({})).headers.get("location") ?? "",
        /^\/login/,
      );

      // The header shows where a record sits, with one h1 per page.
      const record = await page(`/admin/connections/${connectionId}`);
      assert.match(record, /aria-label="Đường dẫn"/);
      assert.match(record, /<a[^>]*href="\/admin\/connections"[^>]*>Kết nối</);

      // The new name comes back in a new cookie, which the header then shows.
      const renamed = await patch("/api/admin/account/profile", {
        name: "Trà Nguyễn",
      });
      assert.equal(renamed.status, 200);
      const renamedCookie = renamed.headers.get("set-cookie")!.split(";")[0]!;
      const header = await fetch(`${app.base}/admin/settings?tab=account`, {
        headers: { Cookie: renamedCookie },
      });
      assert.ok((await header.text()).includes("Tài khoản của Trà Nguyễn"));
    } finally {
      await mongoose.disconnect();
      await app.stop();
    }
  },
);
