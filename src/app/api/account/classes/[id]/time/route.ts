import { accountMutation } from "@/features/accounts/server/api";
import { checkTime } from "@/features/classes/server/teaching";
import { timeCheckSchema } from "@/features/classes/validation";

export const runtime = "nodejs";

/** Says whether a time is free for both people. Saves nothing. */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return accountMutation(request, {
    role: "tutor",
    schema: timeCheckSchema,
    run: (input, account) => checkTime(account, id, input),
  });
}
