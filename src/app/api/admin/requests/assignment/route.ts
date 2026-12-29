import { bulkAssignmentSchema } from "@/features/admin/operations-validation";
import { adminMutation } from "@/features/admin/server/api";
import { assignRequests } from "@/features/admin/server/operations";
export const runtime = "nodejs";
/** One assignee for the requests selected in the list. */
export async function PATCH(request: Request) {
  return adminMutation(request, {
    schema: bulkAssignmentSchema,
    run: assignRequests,
  });
}
