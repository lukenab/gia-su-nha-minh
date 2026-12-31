import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import assert from "node:assert/strict";
import test from "node:test";

import { manageAccountSchema } from "../src/features/accounts/manage.ts";
import { tutorChangeSchema } from "../src/features/accounts/portal.ts";
import {
  getAccess,
  issueLearnerAccount,
  issueTutorAccount,
} from "../src/features/accounts/server/access.ts";
import {
  activateWithGoogle,
  activateWithPassword,
  findSignedInAccount,
  inspectInvite,
  requestAnyPasswordReset,
  resetAnyPassword,
  signInWithGoogle,
  signInWithPassword,
} from "../src/features/accounts/server/accounts.ts";
import {
  getAccountDetail,
  listAccounts,
  listAdministrators,
  manageAccount,
} from "../src/features/accounts/server/manage.ts";
import { Account } from "../src/features/accounts/server/model.ts";
import {
  changeOwnAvailability,
  getLearnerPortal,
  getTutorPortal,
} from "../src/features/accounts/server/portal.ts";
import {
  ACCOUNT_SESSION_SECONDS,
  createAccountCookie,
  readAccountCookie,
} from "../src/features/accounts/server/token.ts";
import { createAdminActor } from "../src/features/admin-auth/server/actor.ts";
import { Connection } from "../src/features/admin/server/connection-model.ts";
import { parseAccountListParams } from "../src/features/admin/validation.ts";
import { LearnerRequest } from "../src/features/learner-requests/server/model.ts";
import { TutorApplication } from "../src/features/tutor-applications/server/model.ts";

process.env.ADMIN_SESSION_SECRET = "s".repeat(48);
process.env.ADMIN_ALLOWED_EMAILS = "tra@example.com";

const actor = createAdminActor("Thanh Trà");
const ORIGIN = "https://example.com";
const PASSWORD = "cầu Ninh Kiều lúc 7 giờ";

type Mail = { to: string[]; subject: string; text: string; html: string };

/** Database plus an email service that records instead of sending. */
async function withApp(
  run: (mail: { sent: Mail[]; accept: boolean }) => Promise<void>,
) {
  const mongo = await MongoMemoryServer.create();
  const mail = { sent: [] as Mail[], accept: true };
  const realFetch = globalThis.fetch;
  process.env.MONGODB_URI = mongo.getUri("gsnm_accounts");
  process.env.RESEND_API_KEY = "test";
  process.env.EMAIL_FROM = "Test <test@example.com>";
  globalThis.fetch = async (url, init) => {
    assert.equal(String(url), "https://api.resend.com/emails");
    if (mail.accept) mail.sent.push(JSON.parse(String(init?.body)));
    return new Response("{}", { status: mail.accept ? 200 : 403 });
  };
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    await run(mail);
  } finally {
    globalThis.fetch = realFetch;
    await mongoose.disconnect();
    await mongo.stop();
    delete process.env.MONGODB_URI;
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
  }
}

let serial = 0;
async function makeTutor(status = "ELIGIBLE") {
  const tutor = await TutorApplication.create({
    referenceCode: `T-${++serial}`,
    fullName: "Gia sư thử",
    phone: "0900000000",
    preferredChannel: "zalo",
    teachingAreas: ["ielts"],
    learnerLevels: ["basic"],
    experience: "one_to_two",
    format: "online",
    availabilitySlots: ["weekday_evening"],
    consentAt: new Date(),
    status,
  });
  return String(tutor._id);
}

async function makeConnection(status = "CONFIRMED") {
  const request = await LearnerRequest.create({
    referenceCode: `R-${++serial}`,
    fullName: "Người học <thử>",
    goal: "ielts",
    currentLevel: "basic",
    format: "online",
    availability: "Tối",
    consentAt: new Date(),
  });
  const agreed = status === "CONFIRMED" ? new Date() : null;
  const connection = await Connection.create({
    request: request._id,
    tutor: new mongoose.Types.ObjectId(),
    requestCode: request.referenceCode,
    tutorCode: "T-0",
    status,
    confirmedAt: agreed,
    statusUpdatedAt: new Date(),
    statusUpdatedBy: "test",
    createdBy: "test",
  });
  return { id: String(connection._id), request: String(request._id) };
}

const tokenIn = (mail: Mail) =>
  /activate\?token=([a-f0-9]{64})/.exec(mail.text)?.[1] ?? "";
const errorOf = (result: { ok: boolean }) =>
  (result as { error?: string }).error;

test("account cookies: signed, limited in time, separate from other values", () => {
  const id = "a".repeat(24);
  const now = Date.now();
  const cookie = createAccountCookie(id, now);
  assert.deepEqual(readAccountCookie(cookie, now), { id, issuedAt: now });
  assert.equal(readAccountCookie(cookie.replace("aaaa", "bbbb"), now), null);
  assert.equal(readAccountCookie(cookie, now - 1), null);
  assert.equal(
    readAccountCookie(cookie, now + ACCOUNT_SESSION_SECONDS * 1000),
    null,
  );
  for (const value of [
    "",
    "x",
    `${id}.${now}.`,
    `${id}.${now}.${"0".repeat(64)}`,
  ])
    assert.equal(readAccountCookie(value, now), null);
});

test("accounts are issued only for approved tutors and agreed connections", async () => {
  await withApp(async (mail) => {
    for (const status of ["NEW", "REVIEWING", "INELIGIBLE"]) {
      const result = await issueTutorAccount(
        actor,
        await makeTutor(status),
        "tutor@example.com",
        ORIGIN,
      );
      assert.equal(errorOf(result), "The tutor profile must be approved.");
    }
    for (const status of ["REVIEWING", "INTRODUCED", "DECLINED"]) {
      const result = await issueLearnerAccount(
        actor,
        (await makeConnection(status)).id,
        "learner@example.com",
        ORIGIN,
      );
      assert.match(errorOf(result) ?? "", /Both sides must agree/);
    }
    const tutor = await makeTutor();
    assert.equal(
      errorOf(await issueTutorAccount(actor, tutor, "not an email", ORIGIN)),
      "Enter a valid email address.",
    );
    assert.equal(
      errorOf(await issueTutorAccount(actor, tutor, "TRA@example.com", ORIGIN)),
      "This email belongs to a team member.",
    );
    assert.equal(await Account.countDocuments({}), 0);
    assert.equal(mail.sent.length, 0);
    await assert.rejects(
      issueTutorAccount({} as never, tutor, "tutor@example.com", ORIGIN),
    );
  });
});

test("activation: single use, new link replaces the old, then sign-in", async () => {
  await withApp(async (mail) => {
    const connection = await makeConnection();
    assert.deepEqual(await getAccess(actor, "learner", connection.request), {
      state: "none",
    });
    const issue = (email = "Learner@example.com") =>
      issueLearnerAccount(actor, connection.id, email, ORIGIN);
    assert.deepEqual(await issue(), {
      ok: true,
      data: { state: "sent", emailed: true },
    });
    const first = tokenIn(mail.sent[0]!);
    assert.deepEqual(mail.sent[0]!.to, ["learner@example.com"]);
    assert.match(mail.sent[0]!.html, /Người học &#60;thử&#62;/);
    assert.equal((await inspectInvite(first))?.email, "learner@example.com");

    // The page shows the same link; the database alone does not reveal it.
    const access = await getAccess(actor, "learner", connection.request);
    assert.equal(
      access.state === "sent" && access.path,
      `/activate?token=${first}`,
    );
    const saved = await Account.findOne({}).lean();
    assert.doesNotMatch(JSON.stringify(saved), new RegExp(first));

    // Not active yet: neither way of signing in works.
    assert.equal(
      (await signInWithPassword("learner@example.com", PASSWORD)).ok,
      false,
    );
    assert.deepEqual(await signInWithGoogle("learner@example.com"), {
      error: "not_activated",
    });

    // A corrected email replaces the account that was not activated.
    mail.accept = false;
    assert.deepEqual(await issue("dung@example.com"), {
      ok: true,
      data: { state: "sent", emailed: false },
    });
    assert.equal(await Account.countDocuments({}), 1);
    assert.equal(await inspectInvite(first), null);
    const unsent = await getAccess(actor, "learner", connection.request);
    assert.equal(unsent.state === "sent" && unsent.emailed, false);

    mail.accept = true;
    await issue("dung@example.com");
    const token = tokenIn(mail.sent.at(-1)!);
    assert.equal((await activateWithPassword(token, "short")).ok, false);
    assert.equal((await activateWithPassword({ $ne: "" }, PASSWORD)).ok, false);
    const both = await Promise.all([
      activateWithPassword(token, PASSWORD),
      activateWithPassword(token, PASSWORD),
    ]);
    assert.equal(both.filter((result) => result.ok).length, 1);
    assert.equal(await inspectInvite(token), null);
    assert.equal(
      (await getAccess(actor, "learner", connection.request)).state,
      "active",
    );
    assert.match(errorOf(await issue()) ?? "", /already has an active account/);

    const signedIn = await signInWithPassword("Dung@example.com", PASSWORD);
    assert.ok(signedIn.ok && signedIn.data.kind === "account");
    const session = { id: signedIn.data.id, issuedAt: Date.now() };
    assert.deepEqual(await findSignedInAccount(session), {
      id: session.id,
      email: "dung@example.com",
      name: "Người học <thử>",
      role: "learner",
      records: [connection.request],
    });

    // A returning learner keeps the account; no second link is sent.
    const sent = mail.sent.length;
    const again = await makeConnection();
    assert.deepEqual(
      await issueLearnerAccount(actor, again.id, "dung@example.com", ORIGIN),
      { ok: true, data: { state: "active", emailed: false } },
    );
    assert.equal(mail.sent.length, sent);
    assert.equal((await findSignedInAccount(session))?.records.length, 2);
    assert.equal(
      errorOf(
        await issueTutorAccount(
          actor,
          await makeTutor(),
          "dung@example.com",
          ORIGIN,
        ),
      ),
      "This email already has an account with another role.",
    );
  });
});

test("activation with Google needs the invited email; links expire", async () => {
  await withApp(async (mail) => {
    const tutor = await makeTutor();
    await issueTutorAccount(actor, tutor, "tutor@example.com", ORIGIN);
    const token = tokenIn(mail.sent[0]!);
    assert.deepEqual(await activateWithGoogle(token, "other@example.com"), {
      error: "wrong_email",
    });
    await Account.updateOne({}, { inviteExpiresAt: new Date(Date.now() - 1) });
    assert.equal(await inspectInvite(token), null);
    assert.deepEqual(await getAccess(actor, "tutor", tutor), {
      state: "expired",
      email: "tutor@example.com",
    });
    assert.deepEqual(await activateWithGoogle(token, "tutor@example.com"), {
      error: "google_failed",
    });

    await issueTutorAccount(actor, tutor, "tutor@example.com", ORIGIN);
    const fresh = tokenIn(mail.sent[1]!);
    assert.ok("id" in (await activateWithGoogle(fresh, "tutor@example.com")));
    assert.ok("id" in (await signInWithGoogle("tutor@example.com")));
    assert.deepEqual(await signInWithGoogle("stranger@example.com"), {
      error: "not_allowed",
    });
  });
});

test("a password link works for accounts and ends earlier sessions", async () => {
  await withApp(async (mail) => {
    const tutor = await makeTutor();
    await issueTutorAccount(actor, tutor, "tutor@example.com", ORIGIN);
    // Before activation there is no account to recover.
    await requestAnyPasswordReset("tutor@example.com", ORIGIN);
    assert.equal(mail.sent.length, 1);
    const activated = await activateWithGoogle(
      tokenIn(mail.sent[0]!),
      "tutor@example.com",
    );
    assert.ok("id" in activated);
    const session = { id: activated.id, issuedAt: Date.now() - 1000 };
    assert.ok(await findSignedInAccount(session));

    // Someone who uses Google may add a password this way.
    await requestAnyPasswordReset("tutor@example.com", ORIGIN);
    assert.match(mail.sent[1]!.subject, /Đặt mật khẩu mới/);
    const token = new URL(
      /https:\S+reset-password\S+/.exec(mail.sent[1]!.text)![0],
    ).searchParams.get("token");
    const reset = await resetAnyPassword({
      token,
      password: PASSWORD,
      name: "Tên khác",
    });
    assert.ok(reset.ok);
    assert.equal(await findSignedInAccount(session), null);
    const signedIn = await signInWithPassword("tutor@example.com", PASSWORD);
    assert.ok(signedIn.ok);
    assert.equal((await Account.findOne({}).lean())?.name, "Gia sư thử");
  });
});

/** One tutor and one learner with an agreed connection between them. */
async function makePair(status: string, agreed = true) {
  const tutor = await makeTutor();
  await TutorApplication.updateOne(
    { _id: tutor },
    { email: "tutor@example.com", internalNote: "bí mật nội bộ" },
  );
  const { id, request } = await makeConnection("CONFIRMED");
  await LearnerRequest.updateOne(
    { _id: request },
    { phone: "0911111111", internalNote: "bí mật nội bộ" },
  );
  await Connection.updateOne(
    { _id: id },
    { tutor, status, confirmedAt: agreed ? new Date() : null },
  );
  return {
    id,
    learner: { role: "learner" as const, records: [request] },
    tutor: { role: "tutor" as const, records: [tutor] },
  };
}

test("contact details only while both sides agree, and only their own", async () => {
  await withApp(async () => {
    const pair = await makePair("CONFIRMED");
    const other = await makePair("STARTED");
    // Agreed but not paid: both see each other's name, never how to reach them.
    const unpaid = [
      await getLearnerPortal(pair.learner),
      await getTutorPortal(pair.tutor),
    ] as const;
    assert.equal(unpaid[0].connections[0]!.tutor?.contact, null);
    assert.equal(unpaid[0].connections[0]!.paid, false);
    assert.equal(unpaid[1]!.learners[0]!.contact, null);
    assert.doesNotMatch(
      JSON.stringify(unpaid),
      /0900000000|0911111111|@example\.com/,
    );

    await Connection.updateOne(
      { _id: pair.id },
      { paymentStatus: "PAID", feeAmount: 50_000 },
    );
    const learner = await getLearnerPortal(pair.learner);
    assert.deepEqual(
      learner.connections.map((connection) => connection.id),
      [pair.id],
    );
    const [connection] = learner.connections;
    assert.equal(connection!.tutor?.contact?.phone, "0900000000");
    assert.equal(connection!.tutor?.contact?.email, "tutor@example.com");
    assert.deepEqual([connection!.fee, connection!.paid], [50_000, true]);
    assert.equal(
      (await getLearnerPortal(other.learner)).connections[0]!.started,
      true,
    );
    const tutor = await getTutorPortal(pair.tutor);
    assert.deepEqual(
      tutor!.learners.map((item) => [item.id, item.contact?.phone]),
      [[pair.id, "0911111111"]],
    );
    assert.doesNotMatch(JSON.stringify([learner, tutor]), /bí mật|history/i);

    // Undoing the payment hides the contact details again.
    await Connection.updateOne({ _id: pair.id }, { paymentStatus: "UNPAID" });
    assert.equal(
      (await getLearnerPortal(pair.learner)).connections[0]!.tutor?.contact,
      null,
    );
    assert.equal(
      (await getTutorPortal(pair.tutor))!.learners[0]!.contact,
      null,
    );
    await Connection.updateOne({ _id: pair.id }, { paymentStatus: "PAID" });

    // Before both agree, after it ends, or if only the status says so.
    for (const [status, confirmedAt] of [
      ["REVIEWING", null],
      ["INTRODUCED", null],
      ["CONFIRMED", null],
      ["DECLINED", null],
      ["DECLINED", new Date()],
    ] as const) {
      await Connection.updateOne({ _id: pair.id }, { status, confirmedAt });
      const hidden = await getLearnerPortal(pair.learner);
      assert.deepEqual(hidden.connections, []);
      assert.equal(hidden.latestNeeds?.goal, "ielts");
      assert.deepEqual((await getTutorPortal(pair.tutor))!.learners, []);
    }

    // An account of one kind never reads the page of the other.
    await assert.rejects(getLearnerPortal(pair.tutor));
    await assert.rejects(getTutorPortal(pair.learner));
    assert.equal(await getTutorPortal({ role: "tutor", records: [] }), null);
  });
});

test("a tutor changes only their own approved profile", async () => {
  await withApp(async () => {
    const { tutor, learner } = await makePair("CONFIRMED");
    const [id] = tutor.records;
    const read = async () => (await TutorApplication.findById(id).lean())!;
    const evening = ["weekday_evening" as const];
    const more = [...evening, "weekend_morning" as const];

    assert.ok(
      await changeOwnAvailability(tutor, { slots: more, expected: evening }),
    );
    // The page showed an older schedule: nothing is overwritten.
    assert.equal(
      await changeOwnAvailability(tutor, { slots: evening, expected: evening }),
      false,
    );
    assert.deepEqual([...(await read()).availabilitySlots], more);
    // A few choices in a row stay one entry in the team's history.
    await changeOwnAvailability(tutor, { slots: evening, expected: more });
    assert.equal((await read()).statusHistory.length, 1);

    assert.ok(
      await changeOwnAvailability(tutor, { accepting: true, expected: false }),
    );
    const saved = await read();
    assert.equal(saved.acceptingStudents, true);
    assert.equal(saved.availabilityUpdatedBy, "Gia sư thử");
    assert.equal(saved.statusHistory.at(-1)!.to, "Taking learners");

    const pause = { accepting: false, expected: true };
    assert.equal(await changeOwnAvailability(learner, pause), false);
    await TutorApplication.updateOne({ _id: id }, { status: "REVIEWING" });
    assert.equal(await changeOwnAvailability(tutor, pause), false);

    for (const body of [
      { slots: [], expected: evening },
      { slots: ["midnight"], expected: evening },
      { slots: ["weekday_evening", "weekday_evening"], expected: evening },
      { accepting: "yes", expected: false },
      { status: "ELIGIBLE" },
    ])
      assert.equal(tutorChangeSchema.safeParse(body).success, false);
  });
});

const list = (query: Record<string, string> = {}) =>
  listAccounts(actor, parseAccountListParams(query));

test("the accounts page lists who has an account and who still needs one", async () => {
  await withApp(async (mail) => {
    const tutor = await makeTutor();
    await makeTutor("REVIEWING");
    const connection = await makeConnection();
    await makeConnection("INTRODUCED");
    // The same request may have more than one connection: still one person.
    const first = (await Connection.findById(connection.id).lean())!;
    const { _id, ...copy } = first;
    assert.ok(_id);
    const latest = await Connection.create({
      ...copy,
      tutor: new mongoose.Types.ObjectId(),
      confirmedAt: new Date(Date.now() + 1000),
    });

    let { counts, result } = await list();
    assert.deepEqual([counts.all, counts.needs, counts.admins], [2, 2, 1]);
    assert.deepEqual(result.items.map((row) => row.href).sort(), [
      `/admin/connections/${String(latest._id)}`,
      `/admin/tutors/${tutor}`,
    ]);

    await issueTutorAccount(actor, tutor, "tutor@example.com", ORIGIN);
    ({ counts, result } = await list({ state: "waiting" }));
    assert.deepEqual([counts.needs, counts.waiting], [1, 1]);
    assert.equal(result.items[0]!.email, "tutor@example.com");
    assert.ok(result.items[0]!.until! > new Date());

    await activateWithPassword(tokenIn(mail.sent[0]!), PASSWORD);
    ({ counts } = await list());
    assert.deepEqual([counts.waiting, counts.active], [0, 1]);
    // Search and role narrow the rows and the numbers on the tabs.
    assert.equal((await list({ q: "TUTOR@" })).counts.all, 1);
    assert.equal((await list({ q: "người học" })).counts.all, 1);
    assert.equal((await list({ role: "learner" })).counts.active, 0);
    assert.equal((await list({ q: ".*" })).counts.all, 0);

    assert.deepEqual(
      (await listAdministrators(actor)).map((admin) => admin.email),
      ["tra@example.com"],
    );
    await assert.rejects(listAccounts({} as never, parseAccountListParams({})));
    await assert.rejects(listAdministrators({} as never));
    await assert.rejects(getAccountDetail({} as never, tutor));
  });
});

test("suspending ends the session and every way in, until reopened", async () => {
  await withApp(async (mail) => {
    const tutor = await makeTutor();
    await issueTutorAccount(actor, tutor, "tutor@example.com", ORIGIN);
    const id = String((await Account.findOne({}).lean())!._id);
    const run = (input: Parameters<typeof manageAccount>[2]) =>
      manageAccount(actor, id, input, ORIGIN);
    const suspend = { action: "suspend" as const, reason: "Yêu cầu của nhóm" };
    // Nothing to suspend or reset before the account is activated.
    assert.equal((await run(suspend)).ok, false);
    assert.equal((await run({ action: "password_link" })).ok, false);

    await activateWithPassword(tokenIn(mail.sent[0]!), PASSWORD);
    const session = { id, issuedAt: Date.now() };
    assert.ok(await findSignedInAccount(session));

    assert.ok((await run({ action: "password_link" })).ok);
    assert.match(mail.sent[1]!.subject, /Đặt mật khẩu mới/);
    const reset = new URL(
      /https:\S+reset-password\S+/.exec(mail.sent[1]!.text)![0],
    ).searchParams.get("token");
    const soon = await run({ action: "password_link" });
    assert.match(errorOf(soon) ?? "", /less than a minute ago/);

    assert.ok((await run(suspend)).ok);
    assert.equal((await run(suspend)).ok, false);
    assert.equal(await findSignedInAccount(session), null);
    assert.equal(
      errorOf(await signInWithPassword("tutor@example.com", PASSWORD)),
      "This account is suspended.",
    );
    // Someone guessing passwords is not told about it.
    assert.match(
      errorOf(await signInWithPassword("tutor@example.com", "sai mật khẩu")) ??
        "",
      /incorrect/,
    );
    assert.deepEqual(await signInWithGoogle("tutor@example.com"), {
      error: "suspended",
    });
    const changed = await resetAnyPassword({
      token: reset,
      password: `${PASSWORD} mới`,
      name: "",
    });
    assert.equal(changed.ok, false);
    await Account.updateOne({}, { resetRequestedAt: null });
    await requestAnyPasswordReset("tutor@example.com", ORIGIN);
    assert.equal(mail.sent.length, 2);
    assert.equal((await getAccess(actor, "tutor", tutor)).state, "suspended");
    assert.equal((await list()).counts.suspended, 1);

    assert.ok((await run({ action: "restore" })).ok);
    assert.equal((await run({ action: "restore" })).ok, false);
    assert.ok((await signInWithPassword("tutor@example.com", PASSWORD)).ok);
    const detail = (await getAccountDetail(actor, id))!;
    assert.deepEqual(
      detail.history.map((entry) => [entry.action, entry.by, entry.note]),
      [
        ["issued", "Thanh Trà", ""],
        ["activated", "", ""],
        ["password_link", "Thanh Trà", ""],
        ["suspended", "Thanh Trà", "Yêu cầu của nhóm"],
        ["restored", "Thanh Trà", ""],
      ],
    );
    assert.equal(detail.records[0]!.href, `/admin/tutors/${tutor}`);
    assert.doesNotMatch(JSON.stringify(detail), /scrypt|passwordHash|token/i);
  });
});

test("a suspended learner gets no new request until reopened", async () => {
  await withApp(async (mail) => {
    const one = await makeConnection();
    await issueLearnerAccount(actor, one.id, "learner@example.com", ORIGIN);
    await activateWithPassword(tokenIn(mail.sent[0]!), PASSWORD);
    const id = String((await Account.findOne({}).lean())!._id);
    const reason = "Kiểm tra";
    await manageAccount(actor, id, { action: "suspend", reason }, ORIGIN);
    const two = await makeConnection();
    const again = () =>
      issueLearnerAccount(actor, two.id, "learner@example.com", ORIGIN);
    assert.equal(errorOf(await again()), "The account is suspended.");
    await manageAccount(actor, id, { action: "restore" }, ORIGIN);
    assert.ok((await again()).ok);
    const detail = (await getAccountDetail(actor, id))!;
    assert.deepEqual([detail.records.length, detail.connected], [2, 2]);
    assert.equal(detail.history.at(-1)!.action, "linked");
  });
});

test("closing deletes the account and keeps the records", async () => {
  await withApp(async (mail) => {
    const tutor = await makeTutor();
    await issueTutorAccount(actor, tutor, "tutor@example.com", ORIGIN);
    await activateWithPassword(tokenIn(mail.sent[0]!), PASSWORD);
    const id = String((await Account.findOne({}).lean())!._id);
    const close = () => manageAccount(actor, id, { action: "close" }, ORIGIN);
    await assert.rejects(
      manageAccount({} as never, id, { action: "close" }, ORIGIN),
    );
    assert.ok((await close()).ok);
    assert.equal((await close()).ok, false);
    assert.equal(await Account.countDocuments({}), 0);
    assert.equal(await findSignedInAccount({ id, issuedAt: Date.now() }), null);
    assert.equal(await getAccountDetail(actor, id), null);
    const kept = (await TutorApplication.findById(tutor).lean())!;
    assert.equal(kept.status, "ELIGIBLE");
    assert.equal(kept.accountClosedBy, "Thanh Trà");
    // They asked to leave, so they are not listed as waiting for an account,
    // but the team can still issue a new one from the profile.
    assert.equal((await list()).counts.all, 0);
    assert.ok(
      (await issueTutorAccount(actor, tutor, "tutor@example.com", ORIGIN)).ok,
    );
    assert.equal((await list()).counts.waiting, 1);
  });
});

test("account actions: a reason is needed to suspend, nothing else passes", () => {
  const ok = (body: unknown) => manageAccountSchema.safeParse(body).success;
  assert.ok(ok({ action: "suspend", reason: "Trùng tài khoản" }));
  assert.ok(ok({ action: "close" }));
  for (const body of [
    { action: "suspend" },
    { action: "suspend", reason: "  a " },
    { action: "delete" },
    {},
  ])
    assert.equal(ok(body), false);
});
