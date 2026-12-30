/*
 * The team's accounts page: who has an account, who still needs one, and
 * suspending, reopening or closing an account. Administrators are listed
 * only; ADMIN_ALLOWED_EMAILS decides who they are.
 */
import "server-only";
import type { ServiceResult } from "../../admin/server/service.ts";
import type { parseAccountListParams } from "../../admin/validation.ts";
import type {
  AccountHistoryEntry,
  AccountState,
  ManageAccount,
} from "../manage.ts";
import type { AccountRole } from "../roles.ts";

import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import {
  assertAdminActor,
  type AdminActor,
} from "../../admin-auth/server/actor.ts";
import { allowedEmails } from "../../admin-auth/server/token.ts";
import { AdminUser } from "../../admin-auth/server/user-model.ts";
import { Connection } from "../../admin/server/connection-model.ts";
import { clampPage, paged } from "../../admin/server/queries.ts";
import { LearnerRequest } from "../../learner-requests/server/model.ts";
import { TutorApplication } from "../../tutor-applications/server/model.ts";
import { accountStates } from "../manage.ts";
import { accessOf, learnerMayHaveAccount } from "./access.ts";
import { sendAccountPasswordLink, type AccountDoc } from "./accounts.ts";
import { Account } from "./model.ts";

export type AccountRow = {
  key: string;
  /** The account, or the page where one can be issued. */
  href: string;
  name: string;
  email: string;
  role: AccountRole;
  state: AccountState;
  /** When the activation link ends or ended; only while waiting. */
  until: Date | null;
  lastLoginAt: Date | null;
  since: Date;
};

const iso = (value: unknown) => new Date((value as Date | null) ?? 0);
const text = (value: unknown) => (typeof value === "string" ? value : "");

const stateOf = (account: AccountDoc): AccountState =>
  account.suspendedAt
    ? "suspended"
    : account.activatedAt
      ? "active"
      : "waiting";

/** Learner connections both sides agreed to, newest first. */
async function agreedConnections(filter: Record<string, unknown> = {}) {
  const connections = await Connection.find({
    ...filter,
    confirmedAt: { $ne: null },
  })
    .select("request tutor status confirmedAt")
    .sort({ confirmedAt: -1, _id: -1 })
    .lean();
  return connections.filter(learnerMayHaveAccount);
}

/** Everyone with an account, and those who may get one but have none. */
async function readRows(): Promise<AccountRow[]> {
  const [accounts, tutors, connections] = await Promise.all([
    Account.find()
      .select(
        "email name role records activatedAt suspendedAt inviteExpiresAt lastLoginAt createdAt",
      )
      .lean() as unknown as Promise<AccountDoc[]>,
    TutorApplication.find({ status: "ELIGIBLE", accountClosedAt: null })
      .select("fullName email statusUpdatedAt")
      .lean(),
    agreedConnections(),
  ]);
  const covered = new Set(
    accounts.flatMap(({ role, records }) =>
      records.map((record) => `${role}:${String(record)}`),
    ),
  );
  // One row per request: the latest connection is where the account is issued.
  const byRequest = new Map<string, (typeof connections)[number]>();
  for (const connection of connections) {
    const request = String(connection.request);
    if (!covered.has(`learner:${request}`) && !byRequest.has(request))
      byRequest.set(request, connection);
  }
  const learners = byRequest.size
    ? await LearnerRequest.find({
        _id: { $in: [...byRequest.keys()] },
        accountClosedAt: null,
      })
        .select("fullName email")
        .lean()
    : [];

  const needs = { state: "needs" as const, until: null, lastLoginAt: null };
  return [
    ...accounts.map((account): AccountRow => ({
      key: String(account._id),
      href: `/admin/accounts/${String(account._id)}`,
      name: account.name,
      email: account.email,
      role: account.role,
      state: stateOf(account),
      until: account.activatedAt ? null : iso(account.inviteExpiresAt),
      lastLoginAt: account.lastLoginAt ?? null,
      since: iso(account.createdAt),
    })),
    ...tutors
      .filter((tutor) => !covered.has(`tutor:${String(tutor._id)}`))
      .map((tutor): AccountRow => ({
        ...needs,
        key: `tutor-${String(tutor._id)}`,
        href: `/admin/tutors/${String(tutor._id)}`,
        name: text(tutor.fullName),
        email: text(tutor.email),
        role: "tutor",
        since: iso(tutor.statusUpdatedAt),
      })),
    ...learners.map((learner): AccountRow => {
      const connection = byRequest.get(String(learner._id))!;
      return {
        ...needs,
        key: `learner-${String(learner._id)}`,
        href: `/admin/connections/${String(connection._id)}`,
        name: text(learner.fullName),
        email: text(learner.email),
        role: "learner",
        since: iso(connection.confirmedAt),
      };
    }),
  ];
}

export type AccountListParams = ReturnType<typeof parseAccountListParams>;

export async function listAccounts(
  actor: AdminActor,
  params: AccountListParams,
) {
  assertAdminActor(actor);
  await connectToDatabase();
  const needle = params.q.toLocaleLowerCase("vi");
  const rows = (await readRows()).filter(
    (row) =>
      (!params.role || row.role === params.role) &&
      `${row.name}\n${row.email}`.toLocaleLowerCase("vi").includes(needle),
  );
  const counts = {
    all: rows.length,
    needs: 0,
    waiting: 0,
    active: 0,
    suspended: 0,
    admins: allowedEmails().size,
  };
  for (const row of rows) counts[row.state] += 1;

  // What the team still has to do comes first, then the newest.
  const shown = rows
    .filter((row) => !params.state || row.state === params.state)
    .sort(
      (a, b) =>
        accountStates.indexOf(a.state) - accountStates.indexOf(b.state) ||
        b.since.getTime() - a.since.getTime() ||
        a.key.localeCompare(b.key),
    );
  const page = clampPage(params.page, shown.length, params.size);
  const start = (page - 1) * params.size;
  return {
    counts,
    result: paged(
      shown.slice(start, start + params.size),
      shown.length,
      page,
      params.size,
    ),
  };
}

export async function listAdministrators(actor: AdminActor) {
  assertAdminActor(actor);
  await connectToDatabase();
  const emails = [...allowedEmails()];
  const users = await AdminUser.find({ email: { $in: emails } })
    .select("email name lastLoginAt lastLoginMethod")
    .lean();
  const byEmail = new Map(users.map((user) => [String(user.email), user]));
  return emails
    .map((email) => {
      const user = byEmail.get(email);
      return {
        email,
        name: text(user?.name),
        lastLoginAt: (user?.lastLoginAt as Date | null | undefined) ?? null,
        lastLoginMethod: text(user?.lastLoginMethod),
      };
    })
    .sort(
      (a, b) =>
        (b.lastLoginAt?.getTime() ?? 0) - (a.lastLoginAt?.getTime() ?? 0) ||
        a.email.localeCompare(b.email),
    );
}

/** Accounts issued before the history existed still show these two steps. */
function historyOf(account: AccountDoc): AccountHistoryEntry[] {
  const history = account.history ?? [];
  const has = (...actions: AccountHistoryEntry["action"][]) =>
    history.some((entry) => actions.includes(entry.action));
  return [
    ...(account.invitedAt && !has("issued", "resent")
      ? [
          {
            action: "issued" as const,
            at: account.invitedAt,
            by: account.invitedBy,
          },
        ]
      : []),
    ...(account.activatedAt && !has("activated")
      ? [{ action: "activated" as const, at: account.activatedAt }]
      : []),
    ...history,
  ];
}

export async function getAccountDetail(actor: AdminActor, id: string) {
  assertAdminActor(actor);
  await connectToDatabase();
  const account = (await Account.findById(id).lean()) as AccountDoc | null;
  if (!account) return null;
  const { role } = account;
  const ids = { $in: account.records };
  const [records, connections] = await Promise.all([
    (role === "tutor"
      ? TutorApplication.find({ _id: ids }).select("referenceCode status")
      : LearnerRequest.find({ _id: ids }).select("referenceCode")
    )
      .sort({ createdAt: -1 })
      .lean() as unknown as Promise<
      { _id: unknown; referenceCode: string; status?: string }[]
    >,
    agreedConnections(role === "tutor" ? { tutor: ids } : { request: ids }),
  ]);

  // Where a new link can be sent from, under the same rules as the first one.
  const tutor = records.find((record) => record.status === "ELIGIBLE");
  const from =
    role === "tutor"
      ? tutor && `/api/admin/tutors/${String(tutor._id)}/account`
      : connections[0] &&
        `/api/admin/connections/${String(connections[0]._id)}/account`;
  return {
    name: account.name,
    email: account.email,
    role,
    state: stateOf(account),
    access: accessOf(account),
    issueEndpoint: from || null,
    hasPassword: Boolean(account.passwordHash),
    activatedAt: account.activatedAt ?? null,
    lastLoginAt: account.lastLoginAt ?? null,
    lastLoginMethod: account.lastLoginMethod ?? "",
    invitedBy: account.invitedBy ?? "",
    issuedAt: account.createdAt ?? account.invitedAt ?? null,
    records: records.map((record) => ({
      code: record.referenceCode,
      href: `/admin/${role === "tutor" ? "tutors" : "requests"}/${String(record._id)}`,
    })),
    connected: connections.length,
    history: historyOf(account),
  };
}

const fail = (status: number, error: string): ServiceResult<never> => ({
  ok: false,
  status,
  error,
});
const CHANGED = "The data has changed. Reload the page before saving.";

export async function manageAccount(
  actor: AdminActor,
  id: string,
  input: ManageAccount,
  origin: string,
): Promise<ServiceResult<{ action: ManageAccount["action"] }>> {
  assertAdminActor(actor);
  await connectToDatabase();
  const account = (await Account.findById(id).lean()) as AccountDoc | null;
  if (!account) return fail(404, "Record not found.");
  const done = { ok: true as const, data: { action: input.action } };
  const at = new Date();
  const entry = (action: AccountHistoryEntry["action"], note = "") => ({
    $push: { history: { action, at, by: actor.operator, note } },
  });
  const active = { _id: id, activatedAt: { $ne: null }, suspendedAt: null };

  switch (input.action) {
    case "password_link": {
      if (stateOf(account) !== "active") return fail(409, CHANGED);
      const result = await sendAccountPasswordLink(account.email, origin);
      if (result === "too_soon")
        return fail(
          429,
          "A password link was requested less than a minute ago.",
        );
      if (result === "unsent") return fail(502, "The email could not be sent.");
      if (result === "no_account") return fail(409, CHANGED);
      await Account.updateOne({ _id: id }, entry("password_link"));
      return done;
    }
    case "suspend": {
      const saved = await Account.updateOne(active, {
        // A password link sent earlier stops working as well.
        $set: {
          suspendedAt: at,
          resetTokenHash: null,
          resetTokenExpiresAt: null,
        },
        ...entry("suspended", input.reason),
      });
      return saved.modifiedCount ? done : fail(409, CHANGED);
    }
    case "restore": {
      const saved = await Account.updateOne(
        { _id: id, suspendedAt: { $ne: null } },
        { $set: { suspendedAt: null }, ...entry("restored") },
      );
      return saved.modifiedCount ? done : fail(409, CHANGED);
    }
    case "close": {
      // The records stay. They are marked first: the mark has no effect while
      // the account exists, so stopping halfway leaves nothing wrong.
      const records = { _id: { $in: account.records } };
      const mark = {
        $set: { accountClosedAt: at, accountClosedBy: actor.operator },
      };
      if (account.role === "tutor")
        await TutorApplication.updateMany(records, mark);
      else await LearnerRequest.updateMany(records, mark);
      const removed = await Account.deleteOne({ _id: id });
      return removed.deletedCount ? done : fail(404, "Record not found.");
    }
  }
}
