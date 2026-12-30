import { NextResponse } from "next/server";

import { tutorChangeSchema } from "@/features/accounts/portal";
import { changeOwnAvailability } from "@/features/accounts/server/portal";
import { getAccountSession } from "@/features/accounts/server/session";
import { isSameOrigin, readJsonBody } from "@/shared/server/api";

export const runtime = "nodejs";

const refuse = (status: number, error: string) =>
  NextResponse.json({ error }, { status });

/** A tutor changes their own schedule, or whether they take new learners. */
export async function PATCH(request: Request) {
  try {
    const account = await getAccountSession();
    if (!account)
      return refuse(401, "Your session has expired. Please sign in again.");
    if (account.role !== "tutor" || !isSameOrigin(request))
      return refuse(403, "The request is not valid.");
    const parsed = await readJsonBody(request, "en");
    if ("response" in parsed) return parsed.response;
    const change = tutorChangeSchema.safeParse(parsed.body);
    if (!change.success) return refuse(400, "The submitted data is not valid.");
    return (await changeOwnAvailability(account, change.data))
      ? NextResponse.json({ ok: true })
      : refuse(409, "The data has changed. Reload the page before saving.");
  } catch (error) {
    console.error("[account]", error instanceof Error ? error.name : "error");
    return refuse(503, "Could not save the changes. Please try again later.");
  }
}
