import { NextResponse } from "next/server";

import {
  INVITE_COOKIE,
  NEXT_COOKIE,
  OAUTH_COOKIE,
  appOrigin,
  buildAuthorizeUrl,
  createOAuthRequest,
  googleCallbackPath,
  oauthCookieOptions,
} from "@/features/admin-auth/server/google-oauth";
import {
  adminIsConfigured,
  googleIsConfigured,
} from "@/features/admin-auth/server/session";
import { safeNextPath } from "@/features/admin-auth/server/token";

export const runtime = "nodejs";

/** Sends the browser to Google; the callback route finishes the sign-in. */
export async function GET(request: Request) {
  const origin = appOrigin(request);
  if (!adminIsConfigured() || !googleIsConfigured())
    return NextResponse.redirect(`${origin}/login?error=google_unavailable`);

  const oauth = createOAuthRequest();
  const response = NextResponse.redirect(
    buildAuthorizeUrl({
      clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
      redirectUri: `${origin}${googleCallbackPath}`,
      state: oauth.state,
      nonce: oauth.nonce,
      challenge: oauth.challenge,
    }),
  );
  response.cookies.set(
    OAUTH_COOKIE,
    `${oauth.state}.${oauth.nonce}.${oauth.verifier}`,
    oauthCookieOptions,
  );
  const params = new URL(request.url).searchParams;
  response.cookies.set(
    NEXT_COOKIE,
    safeNextPath(params.get("next")),
    oauthCookieOptions,
  );
  // Always written, so a link opened earlier does not affect this sign-in.
  response.cookies.set(
    INVITE_COOKIE,
    params.get("invite")?.slice(0, 100) ?? "",
    oauthCookieOptions,
  );
  return response;
}
