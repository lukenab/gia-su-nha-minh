import { NextResponse } from "next/server";

import { activateWithPassword } from "@/features/accounts/server/accounts";
import {
  ACCOUNT_COOKIE,
  accountCookieOptions,
  createAccountCookie,
} from "@/features/accounts/server/session";
import { readJsonBody } from "@/shared/server/api";

export const runtime = "nodejs";

/** Sets the first password from the team's link and signs the person in. */
export async function POST(request: Request) {
  const parsed = await readJsonBody(request, "en");
  if ("response" in parsed) return parsed.response;
  const body = (parsed.body ?? {}) as { token?: unknown; password?: unknown };
  try {
    const result = await activateWithPassword(body.token, body.password);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    const response = NextResponse.json({ ok: true });
    response.cookies.set(
      ACCOUNT_COOKIE,
      createAccountCookie(result.data.id),
      accountCookieOptions,
    );
    return response;
  } catch (error) {
    console.error("[auth]", error);
    return NextResponse.json(
      { error: "Could not activate the account. Please try again later." },
      { status: 503 },
    );
  }
}
