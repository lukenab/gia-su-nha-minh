/*
 * Password sign-in with lockout and password reset by email, and recording
 * Google sign-ins of administrators. Who may sign in to /admin is always
 * decided by ADMIN_ALLOWED_EMAILS. Learner and tutor accounts use the same
 * checks on their own collection (features/accounts).
 */
import type { Model } from "mongoose";

import "server-only";
import { createHash, randomBytes } from "node:crypto";

import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import { sendPasswordResetEmail } from "./mailer.ts";
import { hashPassword, passwordProblem, verifyPassword } from "./password.ts";
import {
  displayNameFor,
  isAllowedEmail,
  normalizeEmail,
  normalizeOperatorName,
  type AdminIdentity,
} from "./token.ts";
import { AdminUser } from "./user-model.ts";

export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;
export const RESET_TOKEN_MINUTES = 30;
export const RESET_COOLDOWN_SECONDS = 60;

export type AuthResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

const INVALID = "The email or password is incorrect.";

export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

type UserDoc = {
  _id: unknown;
  email: string;
  name?: string;
  passwordHash?: string | null;
  failedLoginCount?: number;
  lockedUntil?: Date | null;
  resetRequestedAt?: Date | null;
  /** Learner and tutor accounts only. */
  suspendedAt?: Date | null;
};

/** Where the accounts are kept and which of them may be used. */
export type AccountStore = {
  // The two collections share only the fields in UserDoc.
  model: Pick<
    // eslint-disable-next-line typescript/no-explicit-any
    Model<any>,
    "findOne" | "updateOne" | "findOneAndUpdate" | "exists" | "init"
  >;
  allowed: (email: string) => boolean;
  /** Accounts that may ask for a password link. */
  resettable: Record<string, unknown>;
  audience: "admin" | "account";
};

export const adminStore: AccountStore = {
  model: AdminUser,
  allowed: isAllowedEmail,
  resettable: { passwordHash: { $ne: null } },
  audience: "admin",
};

export async function loginWithPassword(
  rawEmail: unknown,
  password: unknown,
): Promise<AuthResult<AdminIdentity>> {
  const result = await verifyLogin(adminStore, rawEmail, password);
  if (!result.ok) return result;
  const { email, name } = result.data;
  return {
    ok: true,
    data: { email, operator: displayNameFor(name, email), method: "password" },
  };
}

export async function verifyLogin(
  { model, allowed }: AccountStore,
  rawEmail: unknown,
  password: unknown,
): Promise<AuthResult<UserDoc>> {
  const email = normalizeEmail(rawEmail);
  if (!email || typeof password !== "string" || !password) {
    return {
      ok: false,
      status: 400,
      error: "Enter your email and password.",
    };
  }
  await connectToDatabase();
  const user = (await model.findOne({ email }).lean()) as UserDoc | null;

  if (!allowed(email) || !user?.passwordHash) {
    await verifyPassword(password, null); // same timing as a real check
    return { ok: false, status: 401, error: INVALID };
  }
  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    const minutes = Math.ceil(
      (user.lockedUntil.getTime() - Date.now()) / 60_000,
    );
    return {
      ok: false,
      status: 429,
      error: `Too many failed sign-ins. Try again in ${minutes} minutes or reset your password.`,
    };
  }

  if (!(await verifyPassword(password, user.passwordHash))) {
    const failures = (user.failedLoginCount ?? 0) + 1;
    const lock = failures >= MAX_FAILED_LOGINS;
    await model.updateOne(
      { _id: user._id },
      lock
        ? {
            $set: {
              failedLoginCount: 0,
              lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000),
            },
          }
        : { $set: { failedLoginCount: failures } },
    );
    return { ok: false, status: 401, error: INVALID };
  }
  // Said only to someone who knows the password.
  if (user.suspendedAt)
    return { ok: false, status: 403, error: "This account is suspended." };

  await model.updateOne(
    { _id: user._id },
    {
      $set: {
        failedLoginCount: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
        lastLoginMethod: "password",
      },
    },
  );
  return { ok: true, data: user };
}

/**
 * The public form must ignore the result: it always answers the same way, so
 * it cannot be used to discover who has an account.
 */
export async function requestPasswordReset(
  rawEmail: unknown,
  origin: string,
  { model, allowed, resettable, audience }: AccountStore = adminStore,
): Promise<"sent" | "unsent" | "too_soon" | "no_account"> {
  const email = normalizeEmail(rawEmail);
  if (!email || !allowed(email)) return "no_account";
  await connectToDatabase();
  if (!(await model.exists({ email, ...resettable }))) return "no_account";
  await model.init(); // the unique email index guards the cooldown

  const now = new Date();
  const token = randomBytes(32).toString("base64url");
  const cooldownStart = new Date(now.getTime() - RESET_COOLDOWN_SECONDS * 1000);
  const updated = await model.findOneAndUpdate(
    {
      email,
      ...resettable,
      $or: [
        { resetRequestedAt: null },
        { resetRequestedAt: { $lt: cooldownStart } },
      ],
    },
    {
      $set: {
        resetTokenHash: hashToken(token),
        resetTokenExpiresAt: new Date(
          now.getTime() + RESET_TOKEN_MINUTES * 60_000,
        ),
        resetRequestedAt: now,
      },
    },
  );
  if (!updated) return "too_soon"; // still inside the cooldown

  const link = `${origin}/reset-password?token=${encodeURIComponent(token)}`;
  return (await sendPasswordResetEmail(
    email,
    link,
    RESET_TOKEN_MINUTES,
    audience,
  ))
    ? "sent"
    : "unsent";
}

export async function resetPassword(
  input: { token: unknown; password: unknown; name: unknown },
  { model, allowed }: AccountStore = adminStore,
): Promise<AuthResult<{ email: string }>> {
  if (typeof input.token !== "string" || input.token.length < 20) {
    return {
      ok: false,
      status: 400,
      error: "The link is not valid or has expired.",
    };
  }
  if (typeof input.password !== "string") {
    return { ok: false, status: 400, error: "Enter a new password." };
  }
  await connectToDatabase();
  const tokenHash = hashToken(input.token);
  const user = (await model
    .findOne({
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { $gt: new Date() },
    })
    .lean()) as UserDoc | null;
  if (!user || !allowed(user.email)) {
    return {
      ok: false,
      status: 400,
      error: "The link is not valid or has expired.",
    };
  }

  const problem = passwordProblem(input.password, user.email);
  if (problem) return { ok: false, status: 422, error: problem };
  const name = normalizeOperatorName(input.name);
  if (!user.name && !name) {
    return {
      ok: false,
      status: 422,
      error: "Enter a display name (2–60 characters).",
    };
  }

  const passwordHash = await hashPassword(input.password);
  // Clearing the token in the same conditional update makes it single-use.
  const updated = await model
    .findOneAndUpdate(
      { _id: user._id, resetTokenHash: tokenHash },
      {
        $set: {
          passwordHash,
          passwordUpdatedAt: new Date(),
          failedLoginCount: 0,
          lockedUntil: null,
          resetTokenHash: null,
          resetTokenExpiresAt: null,
          ...(name ? { name } : {}),
        },
      },
    )
    .lean();
  if (!updated) {
    return {
      ok: false,
      status: 400,
      error: "The link is not valid or has expired.",
    };
  }
  return { ok: true, data: { email: user.email } };
}

/** Whether a reset link is still usable, and if the account needs a name. */
export async function inspectResetToken(
  token: unknown,
  { model, allowed }: AccountStore = adminStore,
) {
  if (typeof token !== "string" || token.length < 20) return null;
  await connectToDatabase();
  const user = (await model
    .findOne({
      resetTokenHash: hashToken(token),
      resetTokenExpiresAt: { $gt: new Date() },
    })
    .select("email name passwordHash")
    .lean()) as UserDoc | null;
  if (!user || !allowed(user.email)) return null;
  return { needsName: !user.name, isFirstPassword: !user.passwordHash };
}

export async function recordGoogleLogin(email: string, googleName: string) {
  await connectToDatabase();
  const name = normalizeOperatorName(googleName) ?? "";
  const user = (await AdminUser.findOneAndUpdate(
    { email },
    {
      $set: { lastLoginAt: new Date(), lastLoginMethod: "google" },
      $setOnInsert: { email, name },
    },
    { upsert: true, new: true },
  ).lean()) as UserDoc;
  // Keep a name the person chose; otherwise use the Google profile name.
  if (!user.name && name)
    await AdminUser.updateOne({ _id: user._id }, { $set: { name } });
  return displayNameFor(user.name || name, email);
}
