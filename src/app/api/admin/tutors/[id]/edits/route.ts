import { adminMutation } from "@/features/admin/server/api";
import { editAnswerSchema } from "@/features/tutor-applications/edit-request";
import { answerEditRequest } from "@/features/tutor-applications/server/edit-requests";

export const runtime = "nodejs";

/** Applies or declines a change the tutor asked for. */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return adminMutation(request, {
    id,
    schema: editAnswerSchema,
    run: (input, actor) => answerEditRequest(id, input, actor),
  });
}
