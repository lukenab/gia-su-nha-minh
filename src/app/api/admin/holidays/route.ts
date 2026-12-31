import { adminMutation } from "@/features/admin/server/api";
import { addHoliday } from "@/features/classes/server/holidays";
import { holidaySchema } from "@/features/classes/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return adminMutation(request, {
    schema: holidaySchema,
    successStatus: 201,
    run: addHoliday,
  });
}
