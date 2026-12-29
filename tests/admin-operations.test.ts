import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";

import { createAdminActor } from "../src/features/admin-auth/server/actor.ts";
import { verifyPassword } from "../src/features/admin-auth/server/password.ts";
import { AdminUser } from "../src/features/admin-auth/server/user-model.ts";
import { Connection } from "../src/features/admin/server/connection-model.ts";
import {
  assignRequest,
  assignRequests,
  confirmParty,
  recordPayment,
  getOperationMetrics,
  setAvailability,
} from "../src/features/admin/server/operations.ts";
import {
  countReadyTutors,
  listRequests,
  listTutors,
} from "../src/features/admin/server/queries.ts";
import {
  changeConnectionStatus,
  createConnection,
} from "../src/features/admin/server/service.ts";
import {
  parseRequestListParams,
  parseTutorListParams,
} from "../src/features/admin/validation.ts";
import { LearnerRequest } from "../src/features/learner-requests/server/model.ts";
import { TutorApplication } from "../src/features/tutor-applications/server/model.ts";

test("confirmations, assignments and receipts enforce business rules and reject stale/duplicate writes", async () => {
  const mongo = await MongoMemoryServer.create();
  const beforeUri = process.env.MONGODB_URI,
    beforeAllowed = process.env.ADMIN_ALLOWED_EMAILS;
  process.env.MONGODB_URI = mongo.getUri("operations_test");
  process.env.ADMIN_ALLOWED_EMAILS = "operator@example.com";
  const who = createAdminActor("Vận hành");
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    await AdminUser.create({
      email: "operator@example.com",
      name: "Vận hành",
      passwordHash: "provisioned",
    });
    const bootstrapPassword = "temporary isolated account password";
    const bootstrap = spawnSync(
      process.execPath,
      ["--conditions=react-server", "scripts/create-admin.mjs"],
      {
        encoding: "utf8",
        timeout: 15000,
        env: {
          ...process.env,
          ADMIN_ALLOWED_EMAILS: "script@example.com",
          ADMIN_BOOTSTRAP_EMAIL: "script@example.com",
          ADMIN_BOOTSTRAP_NAME: "Script Test",
          ADMIN_BOOTSTRAP_PASSWORD: bootstrapPassword,
        },
      },
    );
    assert.equal(bootstrap.status, 0, bootstrap.stderr);
    assert.ok(!bootstrap.stdout.includes(bootstrapPassword));
    const provisioned = await AdminUser.findOne({
      email: "script@example.com",
    }).lean();
    assert.ok(
      provisioned?.passwordHash &&
        (await verifyPassword(bootstrapPassword, provisioned.passwordHash)),
    );
    const resetPassword = "new isolated account password";
    const scriptEnv = {
      ...process.env,
      ADMIN_ALLOWED_EMAILS: "script@example.com",
      ADMIN_BOOTSTRAP_EMAIL: "script@example.com",
      ADMIN_BOOTSTRAP_NAME: "Script Test",
      ADMIN_BOOTSTRAP_PASSWORD: resetPassword,
    };
    const refused = spawnSync(
      process.execPath,
      ["--conditions=react-server", "scripts/create-admin.mjs"],
      { encoding: "utf8", timeout: 15000, env: scriptEnv },
    );
    assert.equal(refused.status, 1);
    assert.ok(refused.stderr.includes("CHƯA THAY ĐỔI MẬT KHẨU"));
    assert.equal(
      (await AdminUser.findOne({ email: "script@example.com" }).lean())
        ?.passwordHash,
      provisioned?.passwordHash,
    );
    const reset = spawnSync(
      process.execPath,
      ["--conditions=react-server", "scripts/create-admin.mjs", "--reset"],
      { encoding: "utf8", timeout: 15000, env: scriptEnv },
    );
    assert.equal(reset.status, 0, reset.stderr);
    assert.ok(!reset.stdout.includes(resetPassword));
    const resetAccount = await AdminUser.findOne({
      email: "script@example.com",
    }).lean();
    assert.ok(
      resetAccount?.passwordHash &&
        (await verifyPassword(resetPassword, resetAccount.passwordHash)),
    );
    const profile = {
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
    };
    const tutor = await TutorApplication.create({
      ...profile,
      referenceCode: "T-1",
    });
    const request = await LearnerRequest.create({
      referenceCode: "R-1",
      fullName: "Người học",
      goal: "ielts",
      currentLevel: "basic",
      format: "online",
      availability: "Tối",
      consentAt: new Date(),
      status: "CONTACTED",
    });
    const requestId = String(request._id),
      tutorId = String(tutor._id);
    // "Ready to introduce" means approved and taking learners, nothing less.
    const copies = await TutorApplication.insertMany([
      { ...profile, referenceCode: "T-2", acceptingStudents: false },
      { ...profile, referenceCode: "T-3", status: "REVIEWING" },
    ]);
    const tutorCodes = (params: Record<string, string>, ids?: string[]) =>
      listTutors(who, parseTutorListParams(params), 25, ids).then((page) =>
        page.items.map((item) => item.referenceCode),
      );
    assert.deepEqual(await tutorCodes({ stage: "ready" }), ["T-1"]);
    assert.deepEqual(await tutorCodes({ stage: "ready", accepting: "no" }), []);
    assert.equal(await countReadyTutors(who, parseTutorListParams({})), 1);
    assert.deepEqual(
      await tutorCodes({ stage: "ready" }, [String(copies[1]!._id)]),
      ["T-3"],
    );
    assert.deepEqual(
      (await tutorCodes({ sort: "oldest" })).toReversed(),
      await tutorCodes({}),
    );
    await TutorApplication.deleteMany({ _id: { $in: copies } });
    assert.equal(
      (
        await assignRequest(
          requestId,
          { email: "outsider@example.com", expected: "" },
          who,
        )
      ).ok,
      false,
    );
    assert.equal(
      (
        await assignRequest(
          requestId,
          { email: "operator@example.com", expected: "" },
          who,
        )
      ).ok,
      true,
    );
    assert.equal(
      (await assignRequest(requestId, { email: "", expected: "" }, who)).ok,
      false,
    );
    // Several at once: each keeps its own check and history entry.
    const others = await LearnerRequest.insertMany(
      ["R-2", "R-3"].map((referenceCode) => ({
        referenceCode,
        fullName: "Người học",
        goal: "ielts",
        currentLevel: "basic",
        format: "online",
        availability: "Tối",
        consentAt: new Date(),
      })),
    );
    const [second, third] = others.map((item) => String(item._id));
    const bulk = (email: string, items: { id: string; expected: string }[]) =>
      assignRequests({ email, items }, who);
    assert.equal(
      (await bulk("outsider@example.com", [{ id: second!, expected: "" }])).ok,
      false,
    );
    const assigned = await bulk("operator@example.com", [
      { id: requestId, expected: "operator@example.com" },
      { id: second!, expected: "" },
      { id: third!, expected: "someone@example.com" },
    ]);
    assert.deepEqual(assigned.ok && assigned.data, { updated: 1, skipped: 1 });
    const stored = await LearnerRequest.find({
      _id: { $in: [requestId, second, third] },
    })
      .sort({ referenceCode: 1 })
      .lean();
    assert.deepEqual(
      stored.map((item) => [item.assignedTo, item.assignmentHistory?.length]),
      [
        ["operator@example.com", 1],
        ["operator@example.com", 1],
        ["", 0],
      ],
    );
    const list = (params: Record<string, string>, ids?: string[]) =>
      listRequests(who, parseRequestListParams(params), 25, ids).then((page) =>
        page.items.map((item) => item.referenceCode),
      );
    assert.deepEqual(await list({ assignedTo: "none" }), ["R-3"]);
    assert.deepEqual(await list({ goal: "toeic" }, [second!]), ["R-2"]);
    assert.deepEqual(
      (await list({ sort: "oldest" })).toReversed(),
      await list({}),
    );
    await LearnerRequest.deleteMany({ _id: { $in: [second, third] } });

    const created = await createConnection(
      { requestId, tutorId, note: "Đã đối chiếu mục tiêu" },
      who,
    );
    assert.ok(created.ok);
    const id = created.data.id;
    assert.ok(
      (
        await changeConnectionStatus(
          id,
          { from: "REVIEWING", to: "INTRODUCED", note: "" },
          who,
        )
      ).ok,
    );
    const payment = {
      action: "receive",
      revision: 0,
      method: "transfer",
      reference: "TX-001",
      paidOn: new Date().toISOString(),
      note: "Đã đối soát ngân hàng",
      amount: 50000,
    } as const;
    assert.equal((await recordPayment(id, payment, who)).ok, false);
    assert.equal(
      (
        await changeConnectionStatus(
          id,
          { from: "INTRODUCED", to: "STARTED", note: "" },
          who,
        )
      ).ok,
      false,
    );
    assert.ok(
      (
        await confirmParty(
          id,
          { side: "learner", revision: 1, note: "Đồng ý qua điện thoại" },
          who,
        )
      ).ok,
    );
    assert.equal(
      (await Connection.findById(id).lean())?.paymentStatus,
      "NOT_DUE",
    );
    assert.equal(
      (
        await confirmParty(
          id,
          { side: "tutor", revision: 0, note: "Đồng ý qua Zalo" },
          who,
        )
      ).ok,
      false,
    );
    assert.ok(
      (
        await confirmParty(
          id,
          { side: "tutor", revision: 2, note: "Đồng ý qua Zalo" },
          who,
        )
      ).ok,
    );
    assert.equal((await Connection.findById(id).lean())?.status, "CONFIRMED");
    let metrics = await getOperationMetrics(who);
    assert.equal(metrics.revenue, 0);
    assert.equal(metrics.outstanding, 1);
    const receipt = {
      ...payment,
      revision: 3,
      paidOn: new Date().toISOString(),
    };
    const writes = await Promise.all([
      recordPayment(id, receipt, who),
      recordPayment(id, receipt, who),
    ]);
    assert.equal(writes.filter((x) => x.ok).length, 1);
    metrics = await getOperationMetrics(who);
    assert.equal(metrics.revenue, 50000);
    assert.equal(metrics.paid, 1);
    assert.equal(metrics.outstanding, 0);
    assert.equal(
      (
        await changeConnectionStatus(
          id,
          { from: "CONFIRMED", to: "DECLINED", note: "Đổi ý sau khi thu phí" },
          who,
        )
      ).ok,
      false,
    );
    assert.ok(
      (
        await recordPayment(
          id,
          {
            ...receipt,
            action: "reverse",
            revision: 4,
            note: "Đã đối soát lại, ghi nhận nhầm",
          },
          who,
        )
      ).ok,
    );
    assert.equal((await getOperationMetrics(who)).revenue, 0);
    assert.equal(
      (await Connection.findById(id).lean())?.operationsHistory.length,
      4,
    );
    assert.ok(
      (
        await setAvailability(
          tutorId,
          { accepting: false, expected: true },
          who,
        )
      ).ok,
    );
    assert.equal((await getOperationMetrics(who)).availableTutors, 0);
    const another = await LearnerRequest.create({
      referenceCode: "R-2",
      fullName: "Người học khác",
      goal: "ielts",
      currentLevel: "basic",
      format: "online",
      availability: "Tối",
      consentAt: new Date(),
      status: "CONTACTED",
    });
    assert.equal(
      (
        await createConnection(
          { requestId: String(another._id), tutorId, note: "" },
          who,
        )
      ).ok,
      false,
    );
    await assert.rejects(
      () => getOperationMetrics({ operator: "forged" } as never),
      /Admin access/,
    );
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
    if (beforeUri) process.env.MONGODB_URI = beforeUri;
    else delete process.env.MONGODB_URI;
    if (beforeAllowed) process.env.ADMIN_ALLOWED_EMAILS = beforeAllowed;
    else delete process.env.ADMIN_ALLOWED_EMAILS;
  }
});
