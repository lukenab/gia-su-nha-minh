import { adminMutation } from "@/features/admin/server/api";
import { endClass } from "@/features/classes/server/service";
import { endClassSchema } from "@/features/classes/validation";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return adminMutation(request, {
    id,
    schema: endClassSchema,
    run: (input, actor) => endClass(id, input, actor),
  });
}
