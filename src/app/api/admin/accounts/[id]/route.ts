import { manageAccountSchema } from "@/features/accounts/manage";
import { manageAccount } from "@/features/accounts/server/manage";
import { appOrigin } from "@/features/admin-auth/server/google-oauth";
import { adminMutation } from "@/features/admin/server/api";

export const runtime = "nodejs";

/** Sends a password link, or suspends, reopens or closes the account. */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return adminMutation(request, {
    id,
    schema: manageAccountSchema,
    run: (input, actor) => manageAccount(actor, id, input, appOrigin(request)),
  });
}
