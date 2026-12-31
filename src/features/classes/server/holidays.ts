/* Days without lessons. New timetables skip them; planned lessons stay. */
import "server-only";
import type { z } from "zod";

import type { AdminActor } from "../../admin-auth/server/actor.ts";
import type { ServiceResult } from "../../admin/server/service.ts";
import type { holidaySchema } from "../validation.ts";

import { todayInVietnam } from "../../../shared/lib/format.ts";
import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import { assertAdminActor } from "../../admin-auth/server/actor.ts";
import { dayOf, type Holiday } from "../timetable.ts";
import { HolidayRecord, StudyClass, type LessonRow } from "./model.ts";

/** Current and coming holidays; past ones no longer change anything. */
export async function upcomingHolidays(): Promise<
  (Holiday & { id: string })[]
> {
  await connectToDatabase();
  const rows = await HolidayRecord.find({ to: { $gte: todayInVietnam() } })
    .select("name from to")
    .sort({ from: 1, _id: 1 })
    .lean();
  return rows.map(({ _id, name, from, to }) => ({
    id: String(_id),
    name: String(name),
    from: String(from),
    to: String(to),
  }));
}

/** With the lessons that were already planned on these days. */
export async function listHolidays(actor: AdminActor) {
  assertAdminActor(actor);
  const holidays = await upcomingHolidays();
  if (!holidays.length) return [];
  const classes = await StudyClass.find({ open: true })
    .select("lessons.at lessons.status")
    .lean();
  const days = classes.flatMap((item) =>
    (item.lessons as LessonRow[])
      .filter((lesson) => lesson.status === "" && lesson.at > new Date())
      .map((lesson) => dayOf(lesson.at.getTime())),
  );
  return holidays.map((holiday) => ({
    ...holiday,
    lessons: days.filter((day) => day >= holiday.from && day <= holiday.to)
      .length,
  }));
}

export async function addHoliday(
  input: z.infer<typeof holidaySchema>,
  actor: AdminActor,
): Promise<ServiceResult<{ id: string }>> {
  assertAdminActor(actor);
  await connectToDatabase();
  const saved = await HolidayRecord.create({
    ...input,
    createdBy: actor.operator,
  });
  return { ok: true, data: { id: String(saved._id) } };
}

export async function removeHoliday(
  id: string,
  actor: AdminActor,
): Promise<ServiceResult<object>> {
  assertAdminActor(actor);
  await connectToDatabase();
  const { deletedCount } = await HolidayRecord.deleteOne({ _id: id });
  return deletedCount
    ? { ok: true, data: {} }
    : { ok: false, status: 404, error: "Record not found." };
}
