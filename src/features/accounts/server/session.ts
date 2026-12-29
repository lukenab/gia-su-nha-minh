import "server-only";
import { cookies } from "next/headers";

import { findSignedInAccount } from "./accounts.ts";
import {
  ACCOUNT_COOKIE,
  ACCOUNT_SESSION_SECONDS,
  readAccountCookie,
} from "./token.ts";

export { ACCOUNT_COOKIE, createAccountCookie } from "./token.ts";

export const accountCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: ACCOUNT_SESSION_SECONDS,
};

/** The signed-in learner or tutor, read from the database on every request. */
export async function getAccountSession() {
  const session = readAccountCookie(
    (await cookies()).get(ACCOUNT_COOKIE)?.value,
  );
  return session && findSignedInAccount(session);
}
