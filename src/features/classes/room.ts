/*
 * One class as its pages show it, and what follows from its lessons, units
 * and scores. Pure rules, shared by the server and the pages.
 */
import {
  attendanceRate,
  heldLessons,
  isUnmarked,
  type LessonStatus,
} from "./progress.ts";
import { dayOf, type Slot } from "./timetable.ts";

export type RoomLesson = {
  id: string;
  /** Position by time, from 1; it changes when a lesson moves past another. */
  number: number;
  at: number;
  status: LessonStatus;
  /** What will be taught, and what was. */
  plan: string;
  topic: string;
  /** Why it was moved or cancelled. */
  why: string;
  /** Said with the attendance, e.g. how late the learner was. */
  note: string;
  movedFrom: number | null;
  makeupFor: number | null;
  /** The learner asked to be excused from it. */
  leave: string;
  leaveAgreed: boolean;
  /** The learner says the attendance is wrong. */
  report: string;
};
export type RoomUnit = {
  id: string;
  name: string;
  goal: string;
  from: number;
  to: number;
  materials: string[];
  done: boolean;
};
export type RoomTest = {
  id: string;
  name: string;
  day: string;
  /** Listening, reading, writing, speaking. */
  scores: number[];
};
export type RoomRemark = {
  id: string;
  at: number;
  good: string;
  improve: string;
  private: boolean;
};
export type Room = {
  id: string;
  revision: number;
  /** When this was read, to tell past lessons from coming ones. */
  readAt: number;
  open: boolean;
  learner: string;
  goal: string;
  target: string;
  format: "online" | "in_person";
  place: string;
  minutes: number;
  scale: number;
  slots: Slot[];
  lessons: RoomLesson[];
  units: RoomUnit[];
  tests: RoomTest[];
  remarks: RoomRemark[];
};

type Timed = Pick<Room, "minutes" | "readAt">;

/** Marked, cancelled, or its time is over. */
export const isPast = (lesson: RoomLesson, room: Timed) =>
  lesson.status !== "" || lesson.at + room.minutes * 60_000 <= room.readAt;

/** Attendance may be taken from the start of the lesson. */
export const canMark = (lesson: RoomLesson, now: number) =>
  lesson.status !== "cancelled" && (lesson.status !== "" || lesson.at <= now);

export const waitsForAnswer = (lesson: RoomLesson, now: number) =>
  lesson.status === "" &&
  lesson.leave !== "" &&
  !lesson.leaveAgreed &&
  lesson.at > now;

/** A learner asks once, before the lesson starts. */
export const canAskLeave = (lesson: RoomLesson, now: number) =>
  lesson.status === "" && lesson.leave === "" && lesson.at > now;

/** A learner may question an attendance until the tutor has answered. */
export const canReport = (lesson: RoomLesson) =>
  lesson.status !== "" && lesson.status !== "cancelled" && lesson.report === "";

/** The next lesson, including one that is going on now. */
export const nextLesson = (room: Room) =>
  room.lessons.find((lesson) => !isPast(lesson, room));

/** The unit whose lessons include this one. */
const unitOf = (room: Pick<Room, "units">, number: number) =>
  room.units.find((unit) => number >= unit.from && number <= unit.to);
/** The first unit that is not finished. */
export const currentUnit = (room: Pick<Room, "units">) =>
  room.units.find((unit) => !unit.done);
export const heldInUnit = (room: Room, unit: RoomUnit) =>
  heldLessons(room.lessons).filter(
    ({ number }) => number >= unit.from && number <= unit.to,
  ).length;

/** What this lesson is about, or "" when nobody planned it yet. */
export const contentOf = (room: Pick<Room, "units">, lesson: RoomLesson) =>
  lesson.topic || lesson.plan || unitOf(room, lesson.number)?.name || "";

/* ------------------------------ to do ------------------------------ */

export type RoomTask = {
  kind: "mark" | "leave" | "report";
  lesson: RoomLesson;
};

/** What the tutor should do in a class, oldest lesson first. */
export function tasksOf(room: Room): RoomTask[] {
  if (!room.open) return [];
  return room.lessons.flatMap((lesson): RoomTask[] =>
    isUnmarked(lesson, room.minutes, room.readAt)
      ? [{ kind: "mark", lesson }]
      : waitsForAnswer(lesson, room.readAt)
        ? [{ kind: "leave", lesson }]
        : lesson.report
          ? [{ kind: "report", lesson }]
          : [],
  );
}

/* ------------------------------ scores ------------------------------ */

/** IELTS rounds the mean to the nearest half band, quarters up. */
export function averageOf(scores: readonly number[], scale: number) {
  const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  return scale === 9
    ? Math.floor(mean * 2 + 0.5) / 2
    : Math.round(mean * 10) / 10;
}

/** The band in a target such as "IELTS 6.5"; other targets are only words. */
export function targetBand({ target, scale }: Pick<Room, "target" | "scale">) {
  if (scale !== 9) return null;
  const band = /(?:^|\D)([1-9](?:[.,]\d)?)(?![\d.,]*\d)/.exec(target)?.[1];
  return band ? Number(band.replace(",", ".")) : null;
}

/* ---------------------------- attendance ---------------------------- */

export function attendanceOf(lessons: readonly RoomLesson[]) {
  const held = heldLessons(lessons);
  const count = (status: LessonStatus) =>
    held.filter((lesson) => lesson.status === status).length;
  const counts = {
    present: count("present"),
    late: count("late"),
    excused: count("excused"),
    absent: count("absent"),
  };
  return {
    counts,
    held: held.length,
    joined: counts.present + counts.late,
    rate: attendanceRate(lessons),
  };
}

export const isToday = (at: number, now: number) => dayOf(at) === dayOf(now);
