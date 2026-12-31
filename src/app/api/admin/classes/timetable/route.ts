import { adminMutation } from "@/features/admin/server/api";
import { previewTimetable } from "@/features/classes/server/service";
import { timetableSchema } from "@/features/classes/validation";

export const runtime = "nodejs";

/** Suggests or checks a timetable. Saves nothing. */
export async function POST(request: Request) {
  return adminMutation(request, {
    schema: timetableSchema,
    run: previewTimetable,
  });
}
