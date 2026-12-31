/* Small questions about classes that other areas ask. */
import "server-only";
import { connectToDatabase } from "../../../shared/server/mongodb.ts";
import { LearnerRequest } from "../../learner-requests/server/model.ts";
import { TutorApplication } from "../../tutor-applications/server/model.ts";
import {
  attendanceReport,
  classWarnings,
  type LessonStatus,
} from "../progress.ts";
import { namesOf } from "./busy.ts";
import { StudyClass } from "./model.ts";

/** Lessons as the progress rules read them, in order of time. */
export const statesOf = (lessons: { at: Date; status?: string | null }[]) =>
  lessons
    .map((lesson) => ({
      at: lesson.at.getTime(),
      status: (lesson.status ?? "") as LessonStatus,
    }))
    .sort((a, b) => a.at - b.at);

/** Open classes, and those among them that need attention. */
async function openClasses() {
  await connectToDatabase();
  const rows = await StudyClass.find({ open: true })
    .select("request tutor goal minutes lessons.at lessons.status")
    .lean();
  const now = Date.now();
  const flagged = rows.flatMap((row) => {
    const warnings = classWarnings(statesOf(row.lessons), row.minutes, now);
    return warnings.length ? [{ row, warnings }] : [];
  });
  return { open: rows.length, flagged };
}

/** For the badge in the sidebar. */
export async function countClassesToCheck() {
  return (await openClasses()).flagged.length;
}

/** Names of the learner and the tutor of each class. */
async function peopleOf(rows: { request: unknown; tutor: unknown }[]) {
  const [learners, tutors] = await Promise.all([
    namesOf(
      LearnerRequest,
      rows.map((row) => row.request),
    ),
    namesOf(
      TutorApplication,
      rows.map((row) => row.tutor),
    ),
  ]);
  return (row: { request: unknown; tutor: unknown }) => ({
    learnerName: learners.get(String(row.request)) ?? "—",
    tutorName: tutors.get(String(row.tutor)) ?? "—",
  });
}

/** The first classes to check, repeated absence before missing attendance. */
export async function classesToCheck(size: number) {
  const { open, flagged } = await openClasses();
  const urgent = (item: (typeof flagged)[number]) =>
    item.warnings.some(({ kind }) => kind === "absentTwice") ? 0 : 1;
  const first = flagged.sort((a, b) => urgent(a) - urgent(b)).slice(0, size);
  const people = await peopleOf(first.map(({ row }) => row));
  return {
    open,
    total: flagged.length,
    items: first.map(({ row, warnings }) => ({
      id: String(row._id),
      goal: row.goal,
      warnings,
      ...people(row),
    })),
  };
}

/** Attendance in a period, ended classes included, with the lowest classes. */
export async function classAttendance(
  period: { start: Date; end: Date },
  size: number,
) {
  await connectToDatabase();
  const [open, found] = await Promise.all([
    StudyClass.countDocuments({ open: true }),
    StudyClass.find({
      lessons: { $elemMatch: { at: { $gte: period.start, $lt: period.end } } },
    })
      .select("request tutor goal lessons.at lessons.status")
      .lean(),
  ]);
  const { rows, ...totals } = attendanceReport(
    found.map((row) => ({ row, lessons: statesOf(row.lessons) })),
    period,
  );
  const shown = rows.slice(0, size);
  const people = await peopleOf(shown.map(({ item }) => item.row));
  return {
    open,
    ...totals,
    classes: rows.length,
    lowest: shown.map(({ item: { row }, held, rate }) => ({
      id: String(row._id),
      goal: row.goal,
      held,
      rate,
      ...people(row),
    })),
  };
}

/** Whether an open class still relies on this connection. */
export async function hasOpenClass(connectionId: string) {
  await connectToDatabase();
  return Boolean(
    await StudyClass.exists({ connection: connectionId, open: true }),
  );
}
