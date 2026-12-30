import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  activateWithGoogle,
  signInWithGoogle,
} from "@/features/accounts/server/accounts";
import {
  ACCOUNT_COOKIE,
  accountCookieOptions,
  createAccountCookie,
} from "@/features/accounts/server/session";
import { activatePath } from "@/features/accounts/server/token";
import { recordGoogleLogin } from "@/features/admin-auth/server/auth";
import {
  INVITE_COOKIE,
  NEXT_COOKIE,
  OAUTH_COOKIE,
  appOrigin,
  decodeJwtPayload,
  exchangeCode,
  googleCallbackPath,
  oauthCookieOptions,
  readOAuthCookie,
  validateIdTokenClaims,
} from "@/features/admin-auth/server/google-oauth";
import {
  ADMIN_COOKIE,
  adminCookieOptions,
  adminIsConfigured,
  createAdminSession,
  googleIsConfigured,
} from "@/features/admin-auth/server/session";
import {
  isAllowedEmail,
  safeNextPath,
  sameText,
} from "@/features/admin-auth/server/token";

export const runtime = "nodejs";

/** Google returns here. Only people who were given an account get a session. */
export async function GET(request: Request) {
  const origin = appOrigin(request);
  const store = await cookies();
  const next = safeNextPath(store.get(NEXT_COOKIE)?.value);
  const invite = store.get(INVITE_COOKIE)?.value;

  /** Each attempt is used once, whatever its result. */
  const finish = (path: string) => {
    const response = NextResponse.redirect(`${origin}${path}`);
    for (const name of [OAUTH_COOKIE, NEXT_COOKIE, INVITE_COOKIE])
      response.cookies.set(name, "", { ...oauthCookieOptions, maxAge: 0 });
    return response;
  };
  const fail = (error: string) => {
    const query = new URLSearchParams({ error });
    if (invite) return finish(`${activatePath(invite)}&${query}`);
    if (next !== "/admin") query.set("next", next);
    return finish(`/login?${query}`);
  };
  if (!adminIsConfigured() || !googleIsConfigured())
    return fail("google_unavailable");

  const params = new URL(request.url).searchParams;
  const stored = readOAuthCookie(store.get(OAUTH_COOKIE)?.value);
  if (!stored || !sameText(params.get("state") ?? "", stored.state))
    return fail("google_failed");
  if (params.get("error") === "access_denied") return fail("google_cancelled");
  const code = params.get("code");
  if (!code) return fail("google_failed");

  try {
    const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
    const idToken = await exchangeCode({
      code,
      verifier: stored.verifier,
      clientId,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      redirectUri: `${origin}${googleCallbackPath}`,
    });
    if (!idToken) return fail("google_failed");
    const result = validateIdTokenClaims(decodeJwtPayload(idToken), {
      clientId,
      nonce: stored.nonce,
    });
    if (!result.ok) return fail("google_failed");
    if (invite || !isAllowedEmail(result.email)) {
      const account = invite
        ? await activateWithGoogle(invite, result.email)
        : await signInWithGoogle(result.email);
      if ("error" in account) return fail(account.error);
      const response = finish("/account");
      response.cookies.set(
        ACCOUNT_COOKIE,
        createAccountCookie(account.id),
        accountCookieOptions,
      );
      return response;
    }

    const operator = await recordGoogleLogin(result.email, result.name);
    const response = finish(next);
    response.cookies.set(
      ADMIN_COOKIE,
      createAdminSession({ email: result.email, operator, method: "google" }),
      adminCookieOptions,
    );
    return response;
  } catch (error) {
    console.error("[google-sign-in]", error);
    return fail("google_failed");
  }
}
