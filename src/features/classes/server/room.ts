/* A stored class as the pages show it. */
import "server-only";
import type { LessonStatus } from "../progress.ts";
import type { Room, RoomLesson } from "../room.ts";
import type { Slot } from "../timetable.ts";
import type { LessonRow } from "./model.ts";

const timeOf = (value: Date | null | undefined) =>
  value ? new Date(value).getTime() : null;

/** The parts of a stored class that `roomOf` needs. */
export type RoomRow = {
  _id: unknown;
  revision?: number | null;
  open: boolean;
  goal: string;
  target: string;
  format: string;
  place?: string | null;
  minutes: number;
  scale: number;
  slots: unknown;
  lessons: unknown;
  units?: unknown;
  tests?: unknown;
  remarks?: unknown;
};

/** Lessons in order of time, numbered from 1. */
export const lessonsOf = (rows: readonly LessonRow[]): RoomLesson[] =>
  [...rows]
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .map((lesson, index) => ({
      id: String(lesson._id),
      number: index + 1,
      at: lesson.at.getTime(),
      status: (lesson.status ?? "") as LessonStatus,
      plan: lesson.plan ?? "",
      topic: lesson.topic ?? "",
      why: lesson.why ?? "",
      note: lesson.note ?? "",
      movedFrom: timeOf(lesson.movedFrom),
      makeupFor: timeOf(lesson.makeupFor),
      leave: lesson.leave ?? "",
      leaveAgreed: lesson.leaveAgreed === true,
      report: lesson.report ?? "",
    }));

type Stored<T> = (Omit<T, "id" | "at"> & { _id: unknown; at?: Date })[];

/** Only plain values, so it can be given to client components. */
export function roomOf(row: RoomRow, learner: string): Room {
  // Classes opened before these fields existed have none of them.
  const units = (row.units ?? []) as Stored<Room["units"][number]>;
  const tests = (row.tests ?? []) as Stored<Room["tests"][number]>;
  const remarks = (row.remarks ?? []) as Stored<Room["remarks"][number]>;
  return {
    id: String(row._id),
    revision: row.revision ?? 0,
    readAt: Date.now(),
    open: row.open,
    learner,
    goal: row.goal,
    target: row.target,
    format: row.format === "in_person" ? "in_person" : "online",
    place: row.place ?? "",
    minutes: row.minutes,
    scale: row.scale,
    slots: (row.slots as Slot[]).map(({ weekday, time }) => ({
      weekday,
      time,
    })),
    lessons: lessonsOf(row.lessons as LessonRow[]),
    units: units.map((unit) => ({
      id: String(unit._id),
      name: unit.name,
      goal: unit.goal,
      from: unit.from,
      to: unit.to,
      materials: [...unit.materials],
      done: unit.done === true,
    })),
    // Oldest first, however they were entered.
    tests: tests
      .map((result) => ({
        id: String(result._id),
        name: result.name,
        day: result.day,
        scores: [...result.scores],
      }))
      .sort((a, b) => a.day.localeCompare(b.day)),
    remarks: remarks
      .map((entry) => ({
        id: String(entry._id),
        at: timeOf(entry.at) ?? 0,
        good: entry.good ?? "",
        improve: entry.improve,
        private: entry.private === true,
      }))
      .sort((a, b) => b.at - a.at),
  };
}
