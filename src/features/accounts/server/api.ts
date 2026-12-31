import "server-only";
import type { z } from "zod";

import { NextResponse } from "next/server";

import type { ServiceResult } from "../../admin/server/service.ts";
import type { AccountRole } from "../roles.ts";
import type { PortalAccount } from "./portal.ts";

import { isSameOrigin, readJsonBody } from "../../../shared/server/api.ts";
import { getAccountSession } from "./session";

const refuse = (status: number, error: string) =>
  NextResponse.json({ error }, { status });

/**
 * A change by the signed-in learner or tutor: session, role and origin first,
 * then the body. What is submitted is never written to logs.
 */
export async function accountMutation<S extends z.ZodType>(
  request: Request,
  {
    role,
    schema,
    maxBody,
    run,
  }: {
    role: AccountRole;
    schema: S;
    maxBody?: number;
    run: (
      input: z.infer<S>,
      account: PortalAccount,
    ) => Promise<ServiceResult<object>>;
  },
) {
  try {
    const account = await getAccountSession();
    if (!account)
      return refuse(401, "Your session has expired. Please sign in again.");
    if (account.role !== role || !isSameOrigin(request))
      return refuse(403, "The request is not valid.");
    const parsed = await readJsonBody(request, "en", maxBody);
    if ("response" in parsed) return parsed.response;
    const input = schema.safeParse(parsed.body);
    if (!input.success) return refuse(400, "The submitted data is not valid.");
    const result = await run(input.data, account);
    return result.ok
      ? NextResponse.json({ ok: true, ...result.data })
      : refuse(result.status, result.error);
  } catch (error) {
    console.error("[account]", error instanceof Error ? error.name : "error");
    return refuse(503, "Could not save the changes. Please try again later.");
  }
}
