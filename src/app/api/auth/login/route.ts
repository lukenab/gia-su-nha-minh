import { NextResponse } from "next/server";

import { signInWithPassword } from "@/features/accounts/server/accounts";
import {
  ACCOUNT_COOKIE,
  accountCookieOptions,
  createAccountCookie,
} from "@/features/accounts/server/session";
import {
  ADMIN_COOKIE,
  adminCookieOptions,
  adminIsConfigured,
  createAdminSession,
} from "@/features/admin-auth/server/session";
import { readJsonBody } from "@/shared/server/api";

export const runtime = "nodejs";

/** One sign-in for administrators, tutors and learners. */
export async function POST(request: Request) {
  if (!adminIsConfigured()) {
    return NextResponse.json(
      { error: "Sign-in is not configured." },
      { status: 503 },
    );
  }
  const parsed = await readJsonBody(request, "en");
  if ("response" in parsed) return parsed.response;
  const body = (parsed.body ?? {}) as { email?: unknown; password?: unknown };

  try {
    const result = await signInWithPassword(body.email, body.password);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    if (result.data.kind === "account") {
      const response = NextResponse.json({ ok: true, next: "/account" });
      response.cookies.set(
        ACCOUNT_COOKIE,
        createAccountCookie(result.data.id),
        accountCookieOptions,
      );
      return response;
    }
    const response = NextResponse.json({ ok: true });
    response.cookies.set(
      ADMIN_COOKIE,
      createAdminSession(result.data.identity),
      adminCookieOptions,
    );
    return response;
  } catch (error) {
    console.error("[auth]", error);
    return NextResponse.json(
      { error: "Could not sign in right now. Please try again later." },
      { status: 503 },
    );
  }
}
