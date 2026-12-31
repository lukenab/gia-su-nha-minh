import { accountMutation } from "@/features/accounts/server/api";
import { teach } from "@/features/classes/server/teaching";
import { teachingRequestSchema } from "@/features/classes/validation";

export const runtime = "nodejs";

/** A tutor changes one of their own classes. */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return accountMutation(request, {
    role: "tutor",
    schema: teachingRequestSchema,
    run: (input, account) => teach(account, id, input),
  });
}
