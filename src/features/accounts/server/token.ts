/*
 * Signed values for learner and tutor accounts: the session cookie and the
 * activation link. Pure Node code (no Next.js imports) so it can be tested.
 */
import "server-only";
import { randomBytes } from "node:crypto";

import { sameText, signText } from "../../admin-auth/server/token.ts";

export const ACCOUNT_COOKIE = "gsnm_account";
export const ACCOUNT_SESSION_SECONDS = 7 * 24 * 60 * 60;

/** Cookie value: `<account id>.<issued at>.<hmac-sha256>`. */
export function createAccountCookie(id: string, now = Date.now()) {
  const payload = `${id}.${now}`;
  const signature = signText("account-session", payload);
  if (!signature) throw new Error("Session secret is not configured");
  return `${payload}.${signature}`;
}

export function readAccountCookie(value = "", now = Date.now()) {
  const match = /^([a-f0-9]{24})\.(\d{13})\.([a-f0-9]{64})$/.exec(value);
  if (!match) return null;
  const [, id = "", issued = "", signature = ""] = match;
  const expected = signText("account-session", `${id}.${issued}`);
  if (!expected || !sameText(signature, expected)) return null;
  const issuedAt = Number(issued);
  if (issuedAt > now || issuedAt + ACCOUNT_SESSION_SECONDS * 1000 <= now)
    return null;
  return { id, issuedAt };
}

export const createInviteNonce = () => randomBytes(24).toString("base64url");

/** The secret part of an activation link; the same nonce gives the same one. */
export function inviteToken(nonce: string) {
  const token = nonce && signText("account-invite", nonce);
  if (!token) throw new Error("Session secret is not configured");
  return token;
}

export const activatePath = (token: string) =>
  `/activate?token=${encodeURIComponent(token)}`;
