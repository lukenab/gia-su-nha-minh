import { z } from "zod";

import { adminMutation } from "@/features/admin/server/api";
import { removeHoliday } from "@/features/classes/server/holidays";

export const runtime = "nodejs";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return adminMutation(request, {
    id,
    schema: z.object({}),
    run: (...[, actor]) => removeHoliday(id, actor),
  });
}
