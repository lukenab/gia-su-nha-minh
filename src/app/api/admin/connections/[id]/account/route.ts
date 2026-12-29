import { issueAccountSchema } from "@/features/accounts/access";
import { issueLearnerAccount } from "@/features/accounts/server/access";
import { appOrigin } from "@/features/admin-auth/server/google-oauth";
import { adminMutation } from "@/features/admin/server/api";

export const runtime = "nodejs";

/** Issues the account, or sends a new activation link. */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return adminMutation(request, {
    id,
    schema: issueAccountSchema,
    run: (input, actor) =>
      issueLearnerAccount(actor, id, input.email, appOrigin(request)),
  });
}
