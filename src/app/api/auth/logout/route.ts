import { NextResponse } from "next/server";

import {
  ACCOUNT_COOKIE,
  accountCookieOptions,
} from "@/features/accounts/server/session";

/** Signs a learner or tutor out; administrators use /api/admin/logout. */
export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ACCOUNT_COOKIE, "", {
    ...accountCookieOptions,
    maxAge: 0,
  });
  return response;
}
