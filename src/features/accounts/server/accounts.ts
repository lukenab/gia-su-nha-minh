/*
 * Learner and tutor accounts: activation from the team's link, sign-in and
 * reading the signed-in person. Issuing them is in ./access.ts.
 */
import "server-only";
import type { AccountRole } from "../roles.ts";

import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import {
  adminStore,
  hashToken,
  inspectResetToken,
  loginWithPassword,
  requestPasswordReset,
  resetPassword,
  verifyLogin,
  type AccountStore,
  type AuthResult,
} from "../../admin-auth/server/auth.ts";
import {
  hashPassword,
  passwordProblem,
} from "../../admin-auth/server/password.ts";
import {
  isAllowedEmail,
  normalizeEmail,
  type AdminIdentity,
} from "../../admin-auth/server/token.ts";
import { Account } from "./model.ts";

const INVALID_LINK = "The link is not valid or has expired.";

export type AccountDoc = {
  _id: unknown;
  email: string;
  role: AccountRole;
  name: string;
  records: unknown[];
  inviteNonce?: string;
  inviteExpiresAt?: Date | null;
  invitedAt?: Date | null;
  inviteEmailed?: boolean;
  activatedAt?: Date | null;
  passwordUpdatedAt?: Date | null;
};

const accountStore: AccountStore = {
  model: Account,
  allowed: () => true,
  // Someone who activated with Google may add a password the same way.
  resettable: { activatedAt: { $ne: null } },
  audience: "account",
};

/* ------------------------------ activation ------------------------------ */

const openInvite = (token: string) => ({
  inviteTokenHash: hashToken(token),
  inviteExpiresAt: { $gt: new Date() },
  activatedAt: null,
});

const isToken = (token: unknown): token is string =>
  typeof token === "string" && /^[a-f0-9]{64}$/.test(token);

export async function inspectInvite(token: unknown) {
  if (!isToken(token)) return null;
  await connectToDatabase();
  const account = (await Account.findOne(openInvite(token))
    .select("email name role")
    .lean()) as AccountDoc | null;
  return (
    account && {
      email: account.email,
      name: account.name,
      role: account.role,
    }
  );
}

async function activate(token: string, changes: Record<string, unknown>) {
  const now = new Date();
  // The conditions are checked again here, so a link works only once.
  const account = (await Account.findOneAndUpdate(openInvite(token), {
    $set: {
      ...changes,
      activatedAt: now,
      termsAcceptedAt: now,
      lastLoginAt: now,
      inviteNonce: "",
      inviteTokenHash: null,
      inviteExpiresAt: null,
    },
  }).lean()) as AccountDoc | null;
  return account && String(account._id);
}

export async function activateWithPassword(
  token: unknown,
  password: unknown,
): Promise<AuthResult<{ id: string }>> {
  const invite = await inspectInvite(token);
  if (!invite || !isToken(token))
    return { ok: false, status: 400, error: INVALID_LINK };
  const problem = passwordProblem(
    typeof password === "string" ? password : "",
    invite.email,
  );
  if (problem) return { ok: false, status: 422, error: problem };
  const id = await activate(token, {
    passwordHash: await hashPassword(password as string),
    passwordUpdatedAt: new Date(),
    lastLoginMethod: "password",
  });
  if (!id) return { ok: false, status: 400, error: INVALID_LINK };
  return { ok: true, data: { id } };
}

/** `email` is the address Google verified; it must be the invited one. */
export async function activateWithGoogle(
  token: string,
  email: string,
): Promise<{ id: string } | { error: "google_failed" | "wrong_email" }> {
  const invite = await inspectInvite(token);
  if (!invite) return { error: "google_failed" };
  if (invite.email !== email) return { error: "wrong_email" };
  const id = await activate(token, { lastLoginMethod: "google" });
  return id ? { id } : { error: "google_failed" };
}

/* ------------------------------- sign-in ------------------------------- */

export type SignedIn =
  | { kind: "admin"; identity: AdminIdentity }
  | { kind: "account"; id: string };

/** One form for everyone: emails on the allow-list are administrators. */
export async function signInWithPassword(
  email: unknown,
  password: unknown,
): Promise<AuthResult<SignedIn>> {
  if (isAllowedEmail(normalizeEmail(email) ?? "")) {
    const admin = await loginWithPassword(email, password);
    return admin.ok
      ? { ok: true, data: { kind: "admin", identity: admin.data } }
      : admin;
  }
  const account = await verifyLogin(accountStore, email, password);
  return account.ok
    ? { ok: true, data: { kind: "account", id: String(account.data._id) } }
    : account;
}

export async function signInWithGoogle(
  email: string,
): Promise<{ id: string } | { error: "not_allowed" | "not_activated" }> {
  await connectToDatabase();
  const account = (await Account.findOneAndUpdate(
    { email, activatedAt: { $ne: null } },
    { $set: { lastLoginAt: new Date(), lastLoginMethod: "google" } },
  ).lean()) as AccountDoc | null;
  if (account) return { id: String(account._id) };
  return {
    error: (await Account.exists({ email })) ? "not_activated" : "not_allowed",
  };
}

export async function findSignedInAccount(session: {
  id: string;
  issuedAt: number;
}) {
  await connectToDatabase();
  const account = (await Account.findOne({
    _id: session.id,
    activatedAt: { $ne: null },
  }).lean()) as AccountDoc | null;
  // A new password ends the sessions opened before it.
  if (
    !account ||
    session.issuedAt < (account.passwordUpdatedAt?.getTime() ?? 0)
  )
    return null;
  return {
    id: session.id,
    email: account.email,
    name: account.name,
    role: account.role,
    records: account.records.map(String),
  };
}

/* ---------------------------- password links ---------------------------- */

export async function requestAnyPasswordReset(email: unknown, origin: string) {
  const store = isAllowedEmail(normalizeEmail(email) ?? "")
    ? adminStore
    : accountStore;
  await requestPasswordReset(email, origin, store);
}

export async function inspectAnyResetToken(token: unknown) {
  return (
    (await inspectResetToken(token)) ??
    (await inspectResetToken(token, accountStore))
  );
}

export async function resetAnyPassword(input: {
  token: unknown;
  password: unknown;
  name: unknown;
}) {
  // The name of a learner or tutor comes from their record, not this form.
  return (await inspectResetToken(input.token, accountStore))
    ? resetPassword({ ...input, name: undefined }, accountStore)
    : resetPassword(input);
}
