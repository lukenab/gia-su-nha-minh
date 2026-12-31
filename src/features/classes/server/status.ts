/* Small questions about classes that other areas ask. */
import "server-only";
import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import { classWarnings, type LessonStatus } from "../progress.ts";
import { StudyClass } from "./model.ts";

/** Lessons as the progress rules read them, in order of time. */
export const statesOf = (lessons: { at: Date; status?: string | null }[]) =>
  lessons
    .map((lesson) => ({
      at: lesson.at.getTime(),
      status: (lesson.status ?? "") as LessonStatus,
    }))
    .sort((a, b) => a.at - b.at);

/** Open classes that need attention, for the badge in the sidebar. */
export async function countClassesToCheck() {
  await connectToDatabase();
  const rows = await StudyClass.find({ open: true })
    .select("minutes lessons.at lessons.status")
    .lean();
  const now = Date.now();
  return rows.filter(
    (row) => classWarnings(statesOf(row.lessons), row.minutes, now).length,
  ).length;
}

/** Whether an open class still relies on this connection. */
export async function hasOpenClass(connectionId: string) {
  await connectToDatabase();
  return Boolean(
    await StudyClass.exists({ connection: connectionId, open: true }),
  );
}
