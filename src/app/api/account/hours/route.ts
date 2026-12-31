import { NextResponse } from "next/server";

import { getAccountSession } from "@/features/accounts/server/session";
import { saveOwnHours } from "@/features/classes/server/hours";
import { hoursSchema } from "@/features/classes/validation";
import { isSameOrigin, readJsonBody } from "@/shared/server/api";

export const runtime = "nodejs";

const refuse = (status: number, error: string) =>
  NextResponse.json({ error }, { status });

/** A learner or tutor saves the hours they are free every week. */
export async function PATCH(request: Request) {
  try {
    const account = await getAccountSession();
    if (!account)
      return refuse(401, "Your session has expired. Please sign in again.");
    if (!isSameOrigin(request)) return refuse(403, "The request is not valid.");
    const parsed = await readJsonBody(request, "en");
    if ("response" in parsed) return parsed.response;
    const input = hoursSchema.safeParse(parsed.body);
    if (!input.success) return refuse(400, "The submitted data is not valid.");
    return (await saveOwnHours(account, input.data))
      ? NextResponse.json({ ok: true })
      : refuse(409, "The data has changed. Reload the page before saving.");
  } catch (error) {
    console.error("[hours]", error instanceof Error ? error.name : "error");
    return refuse(503, "Could not save the changes. Please try again later.");
  }
}
