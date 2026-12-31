import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import assert from "node:assert/strict";
import test from "node:test";

import { createAdminActor } from "../src/features/admin-auth/server/actor.ts";
import {
  ADMIN_COOKIE,
  createAdminSession,
} from "../src/features/admin-auth/server/token.ts";
import { Connection } from "../src/features/admin/server/connection-model.ts";
import {
  confirmParty,
  getOperationMetrics,
  recordPayment,
} from "../src/features/admin/server/operations.ts";
import { getOverview } from "../src/features/admin/server/overview.ts";
import {
  getConnection,
  getDashboard,
  getNavCounts,
  getNotifications,
  listConnections,
  countOverdueRequests,
  listRequests,
} from "../src/features/admin/server/queries.ts";
import { getMatchingReport } from "../src/features/admin/server/reports.ts";
import { AdminSettingsRecord } from "../src/features/admin/server/settings-model.ts";
import {
  getAdminSettings,
  updateAdminSettings,
} from "../src/features/admin/server/settings.ts";
import {
  parseConnectionListParams,
  parseRequestListParams,
} from "../src/features/admin/validation.ts";
import { LearnerRequest } from "../src/features/learner-requests/server/model.ts";
import { TutorApplication } from "../src/features/tutor-applications/server/model.ts";
import {
  registerRouteModules,
  setTestCookies,
} from "./support/route-modules.ts";

const WHO = createAdminActor("Thanh Trà");
const OTHER = createAdminActor("Vận hành");
const HOUR = 3_600_000;
const ago = (hours: number) => new Date(Date.now() - hours * HOUR);

async function withDatabase(run: () => Promise<void>) {
  const mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri("gsnm_admin_settings");
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
    await run();
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
    delete process.env.MONGODB_URI;
  }
}

/** Saves with the current revision, so tests can change settings in a line. */
async function save(responseHours: 12 | 24 | 48, feeAmount: number) {
  const { revision } = await getAdminSettings(WHO);
  const result = await updateAdminSettings(
    { responseHours, feeAmount, revision },
    WHO,
  );
  assert.ok(result.ok);
}

const learner = (code: string, extra: Record<string, unknown> = {}) => ({
  referenceCode: code,
  fullName: `Người học ${code}`,
  goal: "ielts",
  currentLevel: "basic",
  format: "online",
  availability: "Tối",
  consentAt: new Date(),
  status: "NEW",
  ...extra,
});

test("settings start at the defaults and record every change", async () => {
  await withDatabase(async () => {
    assert.deepEqual(await getAdminSettings(WHO), {
      responseHours: 24,
      feeAmount: 50000,
      revision: 0,
      updatedAt: null,
      updatedBy: null,
    });
    // Reading never creates the document.
    assert.equal(await AdminSettingsRecord.countDocuments(), 0);

    const first = await updateAdminSettings(
      { responseHours: 12, feeAmount: 60000, revision: 0 },
      WHO,
    );
    assert.ok(first.ok);
    assert.equal(first.data.revision, 1);
    assert.deepEqual(await getAdminSettings(WHO), first.data);

    const second = await updateAdminSettings(
      { responseHours: 48, feeAmount: 60000, revision: 1 },
      OTHER,
    );
    assert.ok(second.ok);
    assert.equal(second.data.updatedBy, "Vận hành");

    // The same values again are not a change.
    const same = await updateAdminSettings(
      { responseHours: 48, feeAmount: 60000, revision: 2 },
      WHO,
    );
    assert.ok(same.ok);
    assert.equal(same.data.revision, 2);

    const saved = await AdminSettingsRecord.find().lean();
    assert.equal(saved.length, 1);
    assert.deepEqual(
      saved[0]!.history.map(
        (entry: { by: string; from: unknown; to: unknown }) => [
          entry.by,
          entry.from,
          entry.to,
        ],
      ),
      [
        [
          "Thanh Trà",
          { responseHours: 24, feeAmount: 50000 },
          { responseHours: 12, feeAmount: 60000 },
        ],
        [
          "Vận hành",
          { responseHours: 12, feeAmount: 60000 },
          { responseHours: 48, feeAmount: 60000 },
        ],
      ],
    );
    assert.ok(saved[0]!.history.every((entry: { at: Date }) => entry.at));
  });
});

test("a stale or simultaneous save gets a conflict, also the very first one", async () => {
  await withDatabase(async () => {
    const at = (feeAmount: number, revision: number) =>
      updateAdminSettings({ responseHours: 24, feeAmount, revision }, WHO);
    const statuses = (
      results: Awaited<ReturnType<typeof updateAdminSettings>>[],
    ) => results.map((x) => (x.ok ? 200 : x.status)).sort();

    // A revision for settings nobody has saved yet.
    assert.deepEqual(statuses([await at(1000, 3)]), [409]);
    assert.deepEqual(
      statuses(await Promise.all([at(61000, 0), at(62000, 0), at(63000, 0)])),
      [200, 409, 409],
    );
    assert.deepEqual(
      statuses(await Promise.all([at(71000, 1), at(72000, 1)])),
      [200, 409],
    );
    assert.deepEqual(
      statuses([await at(80000, 0), await at(80000, 1)]),
      [409, 409],
    );
    const saved = await AdminSettingsRecord.find().lean();
    assert.equal(saved.length, 1);
    assert.equal(saved[0]!.revision, 2);
    assert.equal(saved[0]!.history.length, 2);
  });
});

test("settings need an actor and never fall back to defaults on an error", async () => {
  const forged = { operator: "Ai đó" } as never;
  await assert.rejects(() => getAdminSettings(forged), /Admin access/);
  await assert.rejects(
    () =>
      updateAdminSettings(
        { responseHours: 24, feeAmount: 0, revision: 0 },
        forged,
      ),
    /Admin access/,
  );
  // No database configured.
  await assert.rejects(() => getAdminSettings(WHO), /MONGODB_URI/);
  await withDatabase(async () => {
    await AdminSettingsRecord.collection.insertOne({
      _id: "team" as never,
      responseHours: 36,
      feeAmount: 50000,
      revision: 1,
      updatedAt: new Date(),
      updatedBy: "tay",
    });
    await assert.rejects(() => getAdminSettings(WHO));
  });
});

test("the deadline setting moves the overdue filter, counts and overview", async () => {
  await withDatabase(async () => {
    await LearnerRequest.collection.insertMany([
      learner("R-6", { createdAt: ago(6) }),
      learner("R-18", { createdAt: ago(18) }),
      learner("R-30", { createdAt: ago(30) }),
      learner("R-60", { createdAt: ago(60) }),
      // Contacted 18 and 30 hours after they arrived.
      learner("C-18", {
        status: "CONTACTED",
        createdAt: ago(50),
        contactedAt: ago(32),
      }),
      learner("C-30", {
        status: "CONTACTED",
        createdAt: ago(50),
        contactedAt: ago(20),
      }),
    ]);

    const expected = [
      { hours: 12, overdue: ["R-18", "R-30", "R-60"], onTime: 0 },
      { hours: 24, overdue: ["R-30", "R-60"], onTime: 1 },
      { hours: 48, overdue: ["R-60"], onTime: 2 },
    ] as const;
    for (const { hours, overdue, onTime } of expected) {
      await save(hours, 50000);
      const settings = await getAdminSettings(WHO);
      const list = await listRequests(
        WHO,
        parseRequestListParams({ overdue: "1" }),
      );
      assert.equal(
        await countOverdueRequests(WHO, parseRequestListParams({})),
        overdue.length,
      );
      assert.deepEqual(
        list.items.map((item) => item.referenceCode).sort(),
        overdue,
      );

      const nav = await getNavCounts(WHO, settings);
      assert.deepEqual(nav, {
        requests: 4,
        overdue: overdue.length,
        tutors: 0,
        classes: 0,
        responseHours: hours,
      });
      const late = (await getNotifications(WHO, settings)).filter(
        (item) => item.title === `Learner request past ${hours} hours`,
      );
      assert.equal(late.length, overdue.length);

      const dashboard = await getDashboard(WHO);
      assert.equal(dashboard.overdue, overdue.length);
      assert.deepEqual(dashboard.contacted, { total: 2, onTime });

      const overview = await getOverview(WHO);
      const report = await getMatchingReport(WHO, "7d");
      assert.equal(overview.responseHours, hours);
      assert.equal(overview.overdue, overdue.length);
      assert.equal(report.kpis.replies.current.onTime, onTime);
      const charted = report.replies.reduce(
        (sum, bucket) => [sum[0]! + bucket.onTime, sum[1]! + bucket.late],
        [0, 0],
      );
      assert.deepEqual(charted, [onTime, 2 - onTime]);
      const oldest = overview.queues.contact.items[0]!;
      assert.equal(
        new Date(oldest.dueAt!).getTime() - new Date(oldest.at).getTime(),
        hours * HOUR,
      );
    }
  });
});

async function introducedConnection(code: string) {
  const tutor = await TutorApplication.create({
    referenceCode: `T-${code}`,
    fullName: "Gia sư",
    phone: "0901234567",
    preferredChannel: "zalo",
    teachingAreas: ["ielts"],
    learnerLevels: ["basic"],
    experience: "one_to_two",
    experienceNote: "Dạy IELTS",
    format: "online",
    availabilitySlots: ["weekday_evening"],
    consentAt: new Date(),
    status: "ELIGIBLE",
    acceptingStudents: true,
  });
  const request = await LearnerRequest.create(
    learner(`R-${code}`, { status: "INTRODUCED" }),
  );
  const connection = await Connection.create({
    request: request._id,
    tutor: tutor._id,
    requestCode: request.referenceCode,
    tutorCode: tutor.referenceCode,
    status: "INTRODUCED",
    statusUpdatedAt: new Date(),
    statusUpdatedBy: "Vận hành",
    createdBy: "Vận hành",
  });
  return String(connection._id);
}

async function agree(id: string) {
  for (const [revision, side] of (["learner", "tutor"] as const).entries())
    assert.ok(
      (await confirmParty(id, { side, revision, note: "Đồng ý" }, WHO)).ok,
    );
}

test("a new fee reaches unpaid connections only, and payments store the amount seen", async () => {
  await withDatabase(async () => {
    const [paid, unpaid, notDue] = await Promise.all(
      ["paid", "unpaid", "notdue"].map(introducedConnection),
    );
    await agree(paid!);
    await agree(unpaid!);
    const pay = (id: string, amount: number | undefined, revision = 2) =>
      recordPayment(
        id,
        {
          action: "receive",
          revision,
          method: "transfer",
          reference: "TX-001",
          paidOn: new Date().toISOString(),
          note: "Đã đối soát",
          amount,
        },
        WHO,
      );
    const shown = async (id: string) =>
      (await getConnection(WHO, id))!.connection.feeAmount;

    assert.ok((await pay(paid!, 50000)).ok);
    await save(24, 80000);

    assert.equal(await shown(paid!), 50000);
    assert.equal(await shown(unpaid!), 80000);
    assert.equal(await shown(notDue!), 80000);
    const list = await listConnections(WHO, parseConnectionListParams({}));
    assert.deepEqual(
      Object.fromEntries(
        list.items.map((item) => [item.requestCode, item.feeAmount]),
      ),
      { "R-paid": 50000, "R-unpaid": 80000, "R-notdue": 80000 },
    );
    const report = await getMatchingReport(WHO, "7d");
    assert.equal(report.kpis.revenue.current, 50000);
    assert.equal(report.kpis.confirmed.current, 2);
    const overview = await getOverview(WHO);
    assert.equal(overview.feeAmount, 80000);
    assert.equal(overview.queues.fees.items.length, 1);
    assert.equal((await getOperationMetrics(WHO)).revenue, 50000);

    // A form opened before the change, and a request without any amount.
    for (const amount of [50000, undefined]) {
      const refused = await pay(unpaid!, amount);
      assert.ok(!refused.ok);
      assert.equal(refused.status, 409);
      assert.match(refused.error, /now 80,000 VND/);
    }
    const untouched = await Connection.findById(unpaid).lean();
    assert.equal(untouched?.paymentStatus, "UNPAID");
    assert.equal(untouched?.operationsRevision, 2);

    assert.ok((await pay(unpaid!, 80000)).ok);
    assert.equal((await getOperationMetrics(WHO)).revenue, 130000);

    // Reversing keeps the amount in the history; the fee follows the setting.
    await save(24, 90000);
    assert.equal(await shown(unpaid!), 80000);
    assert.ok(
      (
        await recordPayment(
          unpaid!,
          {
            action: "reverse",
            revision: 3,
            method: "transfer",
            reference: "",
            paidOn: "",
            note: "Ghi nhận nhầm",
            amount: 80000,
          },
          WHO,
        )
      ).ok,
    );
    assert.equal((await getOperationMetrics(WHO)).revenue, 50000);
    assert.equal(await shown(unpaid!), 90000);
    assert.ok((await pay(unpaid!, 90000, 4)).ok);
    assert.deepEqual(
      (await Connection.findById(unpaid).lean())?.operationsHistory
        .slice(-3)
        .map((entry: { to: string }) => entry.to),
      [
        "Received 80,000 VND",
        "Payment reversed (80,000 VND)",
        "Received 90,000 VND",
      ],
    );
  });
});

test("connections agreed before the setting existed follow it until paid", async () => {
  await withDatabase(async () => {
    const id = await introducedConnection("old");
    await agree(id);
    // Older records stored 50,000 as soon as both sides agreed.
    await Connection.updateOne({ _id: id }, { $set: { feeAmount: 50000 } });
    await save(24, 70000);
    assert.equal((await getConnection(WHO, id))!.connection.feeAmount, 70000);
    assert.equal((await getOperationMetrics(WHO)).revenue, 0);
  });
});

test("the settings API needs a session, is not cached and reports conflicts", async () => {
  const before = {
    secret: process.env.ADMIN_SESSION_SECRET,
    allowed: process.env.ADMIN_ALLOWED_EMAILS,
  };
  process.env.ADMIN_SESSION_SECRET = "s".repeat(48);
  process.env.ADMIN_ALLOWED_EMAILS = "tra@example.com";
  registerRouteModules();
  const settings = await import("../src/app/api/admin/settings/route.ts");
  const summary = await import("../src/app/api/admin/notifications/route.ts");
  const url = "http://localhost/api/admin/settings";
  const patch = (body: unknown) =>
    settings.PATCH(
      new Request(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  const valid = { responseHours: 12, feeAmount: 60000, revision: 0 };
  try {
    await withDatabase(async () => {
      setTestCookies({});
      assert.equal((await settings.GET(new Request(url))).status, 401);
      assert.equal((await patch(valid)).status, 401);
      assert.equal(await AdminSettingsRecord.countDocuments(), 0);

      setTestCookies({
        [ADMIN_COOKIE]: createAdminSession({
          email: "tra@example.com",
          operator: "Thanh Trà",
          method: "password",
        }),
      });
      const read = await settings.GET(new Request(url));
      assert.equal(read.status, 200);
      assert.match(read.headers.get("cache-control") ?? "", /no-store/);
      assert.equal((await read.json()).revision, 0);

      assert.equal((await patch({ ...valid, responseHours: 36 })).status, 400);
      assert.equal((await patch({ ...valid, feeAmount: -1 })).status, 400);
      const saved = await patch(valid);
      assert.equal(saved.status, 200);
      const body = await saved.json();
      assert.deepEqual(
        [body.ok, body.responseHours, body.feeAmount, body.revision],
        [true, 12, 60000, 1],
      );
      assert.equal(body.updatedBy, "Thanh Trà");
      assert.equal((await patch({ ...valid, feeAmount: 1 })).status, 409);

      const counts = (await (await summary.GET(new Request(url))).json())
        .counts;
      assert.equal(counts.responseHours, 12);
    });
    // The database is gone: an error, not the defaults.
    assert.equal((await settings.GET(new Request(url))).status, 503);
  } finally {
    setTestCookies({});
    if (before.secret) process.env.ADMIN_SESSION_SECRET = before.secret;
    else delete process.env.ADMIN_SESSION_SECRET;
    if (before.allowed) process.env.ADMIN_ALLOWED_EMAILS = before.allowed;
    else delete process.env.ADMIN_ALLOWED_EMAILS;
  }
});
