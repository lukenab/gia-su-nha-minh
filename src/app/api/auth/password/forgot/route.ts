import { NextResponse } from "next/server";

import { requestAnyPasswordReset } from "@/features/accounts/server/accounts";
import { appOrigin } from "@/features/admin-auth/server/google-oauth";
import { readJsonBody } from "@/shared/server/api";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const parsed = await readJsonBody(request, "en");
  if ("response" in parsed) return parsed.response;
  const email = (parsed.body as { email?: unknown } | null)?.email;
  try {
    await requestAnyPasswordReset(email, appOrigin(request));
  } catch (error) {
    console.error("[auth]", error);
    return NextResponse.json(
      {
        error:
          "Could not handle the request right now. Please try again later.",
      },
      { status: 503 },
    );
  }
  // Same answer whether or not the address has an account.
  return NextResponse.json({ ok: true });
}
