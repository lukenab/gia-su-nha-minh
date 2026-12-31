import { adminMutation } from "@/features/admin/server/api";
import { createClass } from "@/features/classes/server/service";
import { createClassSchema } from "@/features/classes/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return adminMutation(request, {
    schema: createClassSchema,
    successStatus: 201,
    run: createClass,
  });
}
