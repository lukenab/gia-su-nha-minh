/*
 * The team's side of learner and tutor accounts: who may get one, the
 * activation link and its state. Nothing is sent until an administrator
 * presses the button.
 */
import "server-only";
import type { ServiceResult } from "../../admin/server/service.ts";
import type { AccountAccess } from "../access.ts";
import type { AccountRole } from "../roles.ts";
import type { AccountDoc } from "./accounts.ts";

import { normalizeStatus } from "../../../shared/lib/workflow.ts";
import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import {
  assertAdminActor,
  type AdminActor,
} from "../../admin-auth/server/actor.ts";
import { hashToken } from "../../admin-auth/server/auth.ts";
import { sendInviteEmail } from "../../admin-auth/server/mailer.ts";
import {
  isAllowedEmail,
  normalizeEmail,
} from "../../admin-auth/server/token.ts";
import { Connection } from "../../admin/server/connection-model.ts";
import { LearnerRequest } from "../../learner-requests/server/model.ts";
import { TutorApplication } from "../../tutor-applications/server/model.ts";
import { Account } from "./model.ts";
import { activatePath, createInviteNonce, inviteToken } from "./token.ts";

export const INVITE_DAYS = 7;

const fail = (status: number, error: string): ServiceResult<never> => ({
  ok: false,
  status,
  error,
});

/** State of the account that belongs to a request or a tutor profile. */
export async function getAccess(
  actor: AdminActor,
  role: AccountRole,
  record: string,
): Promise<AccountAccess> {
  assertAdminActor(actor);
  await connectToDatabase();
  const accounts = (await Account.find({
    role,
    records: record,
  }).lean()) as unknown as AccountDoc[];
  const account =
    accounts.find((item) => item.activatedAt) ?? accounts[0] ?? null;
  return account ? accessOf(account) : { state: "none" };
}

export function accessOf(account: AccountDoc): AccountAccess {
  const { email } = account;
  if (account.suspendedAt)
    return {
      state: "suspended",
      email,
      at: account.suspendedAt.toISOString(),
    };
  if (account.activatedAt)
    return { state: "active", email, at: account.activatedAt.toISOString() };
  const until = account.inviteExpiresAt;
  if (!until || !account.inviteNonce || until.getTime() <= Date.now())
    return { state: "expired", email };
  return {
    state: "sent",
    email,
    emailed: Boolean(account.inviteEmailed),
    until: until.toISOString(),
    path: activatePath(inviteToken(account.inviteNonce)),
  };
}

type Issued = { state: "sent" | "active"; emailed: boolean };

async function issue(
  actor: AdminActor,
  input: {
    role: AccountRole;
    record: unknown;
    name: string;
    email: string;
    origin: string;
  },
): Promise<ServiceResult<Issued>> {
  const { role, record, name, origin } = input;
  const email = normalizeEmail(input.email);
  if (!email) return fail(422, "Enter a valid email address.");
  if (isAllowedEmail(email))
    return fail(422, "This email belongs to a team member.");
  await Account.init(); // the unique email index keeps one account per person
  if (
    await Account.exists({ role, records: record, activatedAt: { $ne: null } })
  )
    return fail(409, "This person already has an active account.");

  const existing = (await Account.findOne({
    email,
  }).lean()) as AccountDoc | null;
  if (existing && existing.role !== role)
    return fail(422, "This email already has an account with another role.");

  // The email may have been corrected: the earlier link stops working.
  const dropOthers = async () => {
    const pending = { role, activatedAt: null };
    await Account.deleteMany({
      ...pending,
      email: { $ne: email },
      records: [record],
    });
    await Account.updateMany(
      { ...pending, email: { $ne: email }, records: record },
      { $pull: { records: record } },
    );
  };

  // A returning learner keeps the account, so there is nothing to activate.
  if (existing?.activatedAt) {
    if (existing.suspendedAt) return fail(409, "The account is suspended.");
    await Account.updateOne(
      { _id: existing._id, records: { $ne: record } },
      {
        $addToSet: { records: record },
        $push: {
          history: { action: "linked", at: new Date(), by: actor.operator },
        },
      },
    );
    await dropOthers();
    return { ok: true, data: { state: "active", emailed: false } };
  }

  const nonce = createInviteNonce();
  const token = inviteToken(nonce);
  const now = new Date();
  try {
    await Account.updateOne(
      { email, role, activatedAt: null },
      {
        $set: {
          name,
          inviteNonce: nonce,
          inviteTokenHash: hashToken(token),
          inviteExpiresAt: new Date(now.getTime() + INVITE_DAYS * 864e5),
          invitedAt: now,
          invitedBy: actor.operator,
          inviteEmailed: false,
        },
        $addToSet: { records: record },
        $push: {
          history: {
            action: existing ? "resent" : "issued",
            at: now,
            by: actor.operator,
          },
        },
      },
      { upsert: true },
    );
  } catch (error) {
    // Activated or issued by someone else at the same moment.
    if ((error as { code?: number }).code === 11000)
      return fail(409, "The data has changed. Reload the page before saving.");
    throw error;
  }
  await dropOthers();

  const emailed = await sendInviteEmail(email, {
    name,
    role,
    link: `${origin}${activatePath(token)}`,
    days: INVITE_DAYS,
  });
  if (emailed)
    await Account.updateOne(
      { inviteTokenHash: hashToken(token) },
      { $set: { inviteEmailed: true } },
    );
  return { ok: true, data: { state: "sent", emailed } };
}

/** For the learner of a connection, once both sides have agreed. */
export async function issueLearnerAccount(
  actor: AdminActor,
  connectionId: string,
  email: string,
  origin: string,
): Promise<ServiceResult<Issued>> {
  assertAdminActor(actor);
  await connectToDatabase();
  const connection = await Connection.findById(connectionId).lean();
  if (!connection) return fail(404, "Record not found.");
  if (!learnerMayHaveAccount(connection))
    return fail(409, "Both sides must agree before an account can be issued.");
  const request = await LearnerRequest.findById(connection.request).lean();
  if (!request) return fail(404, "Record not found.");
  return issue(actor, {
    role: "learner",
    record: request._id,
    name: request.fullName,
    email,
    origin,
  });
}

/** For a tutor whose profile was approved. */
export async function issueTutorAccount(
  actor: AdminActor,
  tutorId: string,
  email: string,
  origin: string,
): Promise<ServiceResult<Issued>> {
  assertAdminActor(actor);
  await connectToDatabase();
  const tutor = await TutorApplication.findById(tutorId).lean();
  if (!tutor) return fail(404, "Record not found.");
  if (normalizeStatus("tutor", tutor.status) !== "ELIGIBLE")
    return fail(409, "The tutor profile must be approved.");
  return issue(actor, {
    role: "tutor",
    record: tutor._id,
    name: tutor.fullName,
    email,
    origin,
  });
}

/** Declining a connection clears `confirmedAt`; the status is checked too. */
export const learnerMayHaveAccount = (connection: {
  status?: string;
  confirmedAt?: Date | string | null;
}) =>
  Boolean(connection.confirmedAt) &&
  ["CONFIRMED", "STARTED"].includes(
    normalizeStatus("connection", connection.status),
  );
