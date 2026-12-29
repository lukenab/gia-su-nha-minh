import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  CONNECTION_VIEW,
  REQUEST_VIEW,
  TUTOR_VIEW,
  listCookie,
  parseListPreferences,
} from "../src/features/admin/components/list-preferences.ts";
import { apiErrorText } from "../src/features/admin/i18n/api-errors.ts";
import {
  operationNote,
  operationText,
} from "../src/features/admin/i18n/connection-history.ts";
import {
  moneyText,
  optionLabels,
  slaText,
  statusLabelSet,
} from "../src/features/admin/i18n/format.ts";
import { adminMessages } from "../src/features/admin/i18n/messages/index.ts";
import { convertedPage } from "../src/features/admin/i18n/routes.ts";
import { compareTutor } from "../src/features/admin/matching.ts";
import { bulkAssignmentSchema } from "../src/features/admin/operations-validation.ts";
import { paymentHistoryText } from "../src/features/admin/settings.ts";
import {
  MAX_SELECTED,
  parseConnectionListParams,
  parseRequestListParams,
  parseSelectedIds,
  parseTutorListParams,
} from "../src/features/admin/validation.ts";
import { learnerStatuses } from "../src/shared/lib/workflow.ts";

const ID = "0123456789abcdef01234567";

test("the request, tutor and connection pages are translated", () => {
  for (const path of ["", `/${ID}`])
    assert.equal(convertedPage(`/admin/connections${path}`), "connections");
  for (const path of ["", `/${ID}`])
    assert.equal(convertedPage(`/admin/tutors${path}`), "tutors");
  assert.equal(convertedPage(`/admin/tutors/${ID}/other`), null);
  for (const path of ["", `/${ID}`, `/${ID}/match`])
    assert.equal(convertedPage(`/admin/requests${path}`), "requests");
  for (const path of ["/admin/requests2", `/admin/requests/${ID}/other`])
    assert.equal(convertedPage(path), null);
});

test("list view: five columns by default, remembered in a cookie", () => {
  const standard = {
    compact: false,
    columns: ["goal", "status", "deadline", "assignee"],
  };
  for (const value of [undefined, "", "wide.goal", "<script>"])
    assert.deepEqual(parseListPreferences(REQUEST_VIEW, value), standard);
  assert.deepEqual(
    parseListPreferences(REQUEST_VIEW, "compact.budget.x.goal"),
    {
      compact: true,
      columns: ["goal", "budget"],
    },
  );
  assert.deepEqual(parseListPreferences(REQUEST_VIEW, "standard").columns, []);
  assert.deepEqual(parseListPreferences(TUTOR_VIEW, null).columns, [
    "areas",
    "status",
    "accepting",
    "fee",
  ]);
  assert.deepEqual(parseListPreferences(CONNECTION_VIEW, null).columns, [
    "tutor",
    "status",
    "payment",
    "updated",
  ]);
  const cookie = listCookie(
    REQUEST_VIEW.cookie,
    { compact: true, columns: ["level"] },
    true,
  );
  assert.match(cookie, /^gsnm-admin-requests=compact\.level; Path=\/admin;/);
  assert.match(cookie, /; Secure$/);
});

test("sorting and picked records are read strictly", () => {
  assert.equal(parseRequestListParams({ sort: "oldest" }).sort, "oldest");
  assert.ok(!parseRequestListParams({ sort: "name" }).sort);
  assert.equal(parseTutorListParams({ stage: "ready" }).stage, "ready");
  assert.equal(parseConnectionListParams({ stage: "due" }).stage, "due");
  assert.ok(!parseConnectionListParams({ stage: "review" }).stage);
  assert.equal(parseSelectedIds({}), null);
  // Present but unusable must never mean "everything".
  assert.deepEqual(parseSelectedIds({ ids: "" }), []);
  assert.deepEqual(parseSelectedIds({ ids: `${ID},x,$ne` }), [ID]);
  const items = (count: number) =>
    Array.from({ length: count }, () => ({ id: ID, expected: "" }));
  const valid = (list: unknown) =>
    bulkAssignmentSchema.safeParse({ email: "", items: list }).success;
  assert.ok(valid(items(MAX_SELECTED)));
  assert.ok(!valid(items(MAX_SELECTED + 1)));
  assert.ok(!valid([]));
  assert.ok(!valid([{ id: "x", expected: "" }]));
});

test("values follow the language", () => {
  const hour = 3_600_000;
  assert.equal(moneyText(150000, "vi"), "150.000đ");
  assert.equal(moneyText(150000, "en"), "150,000 VND");
  assert.equal(moneyText(null, "vi"), null);
  assert.equal(
    slaText({ kind: "waiting", ms: 18.5 * hour }, "vi"),
    "Còn 18 giờ 30 phút",
  );
  assert.equal(
    slaText({ kind: "overdue", ms: 36 * hour }, "vi"),
    "Quá hạn 1 ngày 12 giờ",
  );
  assert.equal(
    slaText({ kind: "overdue", ms: 36 * hour }, "en"),
    "Overdue by 1d 12h",
  );
  assert.equal(statusLabelSet("vi").learner.CONTACTED, "Đã liên hệ");
  assert.deepEqual(
    Object.keys(optionLabels("vi").goal),
    Object.keys(optionLabels("en").goal),
  );
  for (const status of learnerStatuses.slice(1))
    assert.ok(status in adminMessages.vi.records.status.verbs.learner);
});

test("tutor comparison: same result in both languages", () => {
  const request = {
    goal: "ielts",
    currentLevel: "basic",
    format: "online",
    budgetMax: 150000,
    availabilitySlots: ["weekday_evening"],
  };
  const tutor = {
    teachingAreas: ["ielts"],
    learnerLevels: ["advanced"],
    format: "either",
    availabilitySlots: ["weekday_evening"],
    expectedFee: 200000,
  };
  const vi = compareTutor(request, tutor, "vi");
  const en = compareTutor(request, tutor, "en");
  assert.deepEqual(
    vi.map((check) => check.state),
    ["match", "match", "mismatch", "match", "mismatch"],
  );
  assert.deepEqual(
    en.map((check) => check.state),
    vi.map((check) => check.state),
  );
  assert.equal(vi[3]?.detail, "Khung giờ trùng: Tối trong tuần");
  assert.match(vi[4]?.detail ?? "", /200\.000đ .* 150\.000đ/);
});

test("stored agreements and payments follow the language", () => {
  const { received, reversed } = paymentHistoryText;
  assert.equal(operationText(received(50000), "vi"), "Đã thu phí 50.000đ");
  assert.equal(
    operationText(reversed(1250000), "vi"),
    "Đã hủy ghi nhận thu phí 1.250.000đ",
  );
  for (const text of [received(50000), reversed(50000), "Learner agreed"])
    assert.equal(operationText(text, "en"), text);
  assert.equal(operationText("Tutor agreed", "vi"), "Gia sư đã đồng ý");
  assert.equal(operationText("Ghi chú khác", "vi"), "Ghi chú khác");

  const stored =
    "Khớp sao kê | lần 2 | transfer | CK-01 | 2026-12-29T03:00:00Z";
  assert.equal(
    operationNote(stored, "vi"),
    "Khớp sao kê | lần 2 · Chuyển khoản · CK-01 · 29/12/2026, 10:00",
  );
  assert.equal(
    operationNote("Paid | cash |  | 2026-12-29T03:00:00Z", "en"),
    "Paid · Cash · 29/12/2026, 10:00",
  );
  assert.equal(operationNote("Đồng ý qua Zalo", "vi"), "Đồng ý qua Zalo");
  assert.equal(operationNote("", "vi"), "");
});

test("API errors: English as sent, Vietnamese by meaning", () => {
  const stale = { status: 409, error: "The data has changed." };
  assert.equal(apiErrorText(stale, "en"), stale.error);
  assert.match(apiErrorText(stale, "vi"), /cập nhật ở nơi khác/);
  assert.match(apiErrorText({ status: 0, error: "x" }, "vi"), /máy chủ/);
  // Translated by exact text, so the server must still send that text.
  const server = ["service", "operations"]
    .map((name) =>
      readFileSync(
        new URL(`../src/features/admin/server/${name}.ts`, import.meta.url),
        "utf8",
      ),
    )
    .join("");
  const { invalid, stale: conflict } = adminMessages.vi.records.errors;
  for (const [status, error] of [
    [422, "This team member has no authorised admin account."],
    [
      422,
      "Contact the learner and record “Contacted” before connecting a tutor.",
    ],
    [422, "Only approved tutor profiles can be connected."],
    [422, "The tutor has not confirmed they are taking new learners."],
    [409, "This tutor is already recorded for this request."],
    [422, "Cannot add a connection"],
    [
      422,
      "Add a short note on what you reviewed (for example documents or sources checked).",
    ],
    [422, "The review date is not valid."],
    [422, "The review date cannot be in the future."],
    [409, "Reviews can only be recorded while the profile is “In review”."],
    [422, "Confirmations can only be recorded after the tutor is introduced."],
    [409, "This side's confirmation is already recorded."],
    [422, "The tutor profile must be approved."],
    [422, "The tutor profile is no longer approved."],
    [422, "Both sides must confirm before lessons can be recorded as started."],
    [
      422,
      "Reconcile and reverse the payment before closing a paid connection.",
    ],
    [422, "The fee is only due after both sides agree to start lessons."],
    [409, "The payment status does not allow this."],
    [
      422,
      "The payment date must be between the connection's confirmation and now.",
    ],
    [422, "Enter the bank transfer reference or description."],
    [409, "The connection fee is now "],
  ] as const) {
    assert.ok(server.includes(error), error);
    assert.ok(
      ![invalid, conflict].includes(apiErrorText({ status, error }, "vi")),
      error,
    );
  }
  const early =
    "Record the identity, experience review before approving the profile.";
  assert.match(
    apiErrorText({ status: 422, error: early }, "vi"),
    /đủ ba bước xác minh/,
  );
  assert.ok(server.includes("review before approving the profile."));
});
