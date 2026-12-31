/*
 * What the lessons of a class say about it: how far it is, attendance and
 * what needs attention. Pure rules, shared by every page that shows a class.
 */
export const lessonStatuses = [
  "",
  "present",
  "late",
  "excused",
  "absent",
  "cancelled",
] as const;
export type LessonStatus = (typeof lessonStatuses)[number];

export type LessonState = { at: number; status: LessonStatus };
export type ClassWarning =
  | { kind: "absentTwice" }
  | { kind: "unmarked"; count: number };

/** Lessons that took place or should have, so attendance is known. */
export const heldLessons = <T extends LessonState>(lessons: readonly T[]) =>
  lessons.filter(({ status }) => status !== "" && status !== "cancelled");

/** Lessons of the course; a cancelled one is not part of it any more. */
export const plannedCount = (lessons: readonly LessonState[]) =>
  lessons.filter(({ status }) => status !== "cancelled").length;

/** Share of held lessons the learner joined, or null before the first. */
export function attendanceRate(lessons: readonly LessonState[]) {
  const held = heldLessons(lessons);
  if (!held.length) return null;
  const joined = held.filter(
    ({ status }) => status === "present" || status === "late",
  );
  return Math.round((joined.length / held.length) * 100);
}

export const isUnmarked = (lesson: LessonState, minutes: number, now: number) =>
  lesson.status === "" && lesson.at + minutes * 60_000 <= now;

/** What the team should look at. `lessons` are in order of time. */
export function classWarnings(
  lessons: readonly LessonState[],
  minutes: number,
  now: number,
): ClassWarning[] {
  const warnings: ClassWarning[] = [];
  const last = heldLessons(lessons).slice(-2);
  if (last.length === 2 && last.every(({ status }) => status === "absent"))
    warnings.push({ kind: "absentTwice" });
  const count = lessons.filter((l) => isUnmarked(l, minutes, now)).length;
  if (count) warnings.push({ kind: "unmarked", count });
  return warnings;
}

type ReportedClass = { lessons: readonly LessonState[] };

/**
 * Attendance of the lessons that fell in a period: how many had each result,
 * and the classes with any, lowest attendance first.
 */
export function attendanceReport<T extends ReportedClass>(
  classes: readonly T[],
  period: { start: Date; end: Date },
) {
  const counts = { present: 0, late: 0, excused: 0, absent: 0 };
  const all: LessonState[] = [];
  const rows = classes.flatMap((item) => {
    const held = heldLessons(item.lessons).filter(
      ({ at }) => at >= period.start.getTime() && at < period.end.getTime(),
    );
    const rate = attendanceRate(held);
    if (rate === null) return [];
    all.push(...held);
    return [{ item, held: held.length, rate }];
  });
  for (const { status } of all)
    if (status !== "" && status !== "cancelled") counts[status] += 1;
  return {
    held: all.length,
    rate: attendanceRate(all),
    counts,
    rows: rows.sort((a, b) => a.rate - b.rate || b.held - a.held),
  };
}
