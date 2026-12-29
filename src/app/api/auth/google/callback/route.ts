import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { recordGoogleLogin } from "@/features/admin-auth/server/auth";
import {
  NEXT_COOKIE,
  OAUTH_COOKIE,
  appOrigin,
  decodeJwtPayload,
  exchangeCode,
  googleCallbackPath,
  oauthCookieOptions,
  readOAuthCookie,
  sameText,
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
} from "@/features/admin-auth/server/token";

export const runtime = "nodejs";

/** Google returns here. Only emails that were given access get a session. */
export async function GET(request: Request) {
  const origin = appOrigin(request);
  const store = await cookies();
  const next = safeNextPath(store.get(NEXT_COOKIE)?.value);

  /** Each attempt is used once, whatever its result. */
  const finish = (path: string) => {
    const response = NextResponse.redirect(`${origin}${path}`);
    for (const name of [OAUTH_COOKIE, NEXT_COOKIE])
      response.cookies.set(name, "", { ...oauthCookieOptions, maxAge: 0 });
    return response;
  };
  const fail = (error: string) => {
    const query = new URLSearchParams({ error });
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
    if (!isAllowedEmail(result.email)) return fail("not_allowed");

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
