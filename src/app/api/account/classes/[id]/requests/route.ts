import { accountMutation } from "@/features/accounts/server/api";
import { askTutor } from "@/features/classes/server/learning";
import { learningRequestSchema } from "@/features/classes/validation";

export const runtime = "nodejs";

/** A learner asks the tutor about a lesson of one of their own classes. */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return accountMutation(request, {
    role: "learner",
    schema: learningRequestSchema,
    run: (input, account) => askTutor(account, id, input),
  });
}
