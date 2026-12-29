import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  parseRequestListPreferences,
  requestListCookie,
} from "../src/features/admin/components/request-preferences.ts";
import { apiErrorText } from "../src/features/admin/i18n/api-errors.ts";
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
import {
  MAX_SELECTED,
  parseRequestListParams,
  parseSelectedIds,
} from "../src/features/admin/validation.ts";
import { learnerStatuses } from "../src/shared/lib/workflow.ts";

const ID = "0123456789abcdef01234567";

test("the list, one request and the tutor choice are translated", () => {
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
    assert.deepEqual(parseRequestListPreferences(value), standard);
  assert.deepEqual(parseRequestListPreferences("compact.budget.x.goal"), {
    compact: true,
    columns: ["goal", "budget"],
  });
  assert.deepEqual(parseRequestListPreferences("standard").columns, []);
  const cookie = requestListCookie({ compact: true, columns: ["level"] }, true);
  assert.match(cookie, /^gsnm-admin-requests=compact\.level; Path=\/admin;/);
  assert.match(cookie, /; Secure$/);
});

test("sorting and picked records are read strictly", () => {
  assert.equal(parseRequestListParams({ sort: "oldest" }).sort, "oldest");
  assert.ok(!parseRequestListParams({ sort: "name" }).sort);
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
  ] as const) {
    assert.ok(server.includes(error), error);
    assert.ok(
      ![invalid, conflict].includes(apiErrorText({ status, error }, "vi")),
      error,
    );
  }
});
