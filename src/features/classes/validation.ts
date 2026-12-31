/*
 * What the class forms may send. The timetable itself is built again on the
 * server, so only the choices are sent, never the dates of the lessons.
 */
import { z } from "zod";

import { todayInVietnam } from "../../shared/lib/format.ts";
import { HOUR_KEYS, addDays } from "./timetable.ts";

export const CLASS_FORMATS = ["online", "in_person"] as const;
export type ClassFormat = (typeof CLASS_FORMATS)[number];
export const LESSON_MINUTES = [90, 60] as const;
export const MAX_PER_WEEK = 3;
export const MAX_LESSONS = 60;
/** Longer than any school break, so a mistyped year is noticed. */
export const MAX_HOLIDAY_DAYS = 60;

const id = z.string().regex(/^[a-f0-9]{24}$/i);
const day = z.iso.date();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/** The first day a class may start: tomorrow in Vietnam. */
export const earliestStart = (now = new Date()) =>
  addDays(todayInVietnam(now), 1);

const start = day.refine(
  (value) =>
    value >= earliestStart() && value <= addDays(todayInVietnam(), 366),
);
const slots = z
  .array(z.object({ weekday: z.number().int().min(0).max(6), time }))
  .min(1)
  .max(7)
  // One lesson a day at most.
  .refine((list) => new Set(list.map((s) => s.weekday)).size === list.length);

const timetable = {
  connection: id,
  minutes: z.literal(LESSON_MINUTES),
  count: z.number().int().min(1).max(MAX_LESSONS),
  from: start,
  format: z.enum(CLASS_FORMATS),
};

/** Asks for suggestions, or checks the times someone picked by hand. */
export const timetableSchema = z.object({
  ...timetable,
  perWeek: z.number().int().min(1).max(MAX_PER_WEEK),
  slots: slots.nullable().default(null),
});

/** A link opens for tutor and learner later, so only web addresses pass. */
export const isWebLink = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

export const createClassSchema = z
  .object({
    ...timetable,
    slots,
    target: z.string().trim().min(1).max(60),
    /** Room link online, address in person; may be added later. */
    place: z.string().trim().max(200).default(""),
  })
  .refine(
    ({ format, place }) => format !== "online" || !place || isWebLink(place),
  );

export const endClassSchema = z.object({
  revision: z.number().int().min(0),
  reason: z.string().trim().min(1).max(120),
});

/* ------------------------------ teaching ------------------------------ */

/** With the lessons a tutor adds later. */
export const MAX_ALL_LESSONS = 120;
export const MAX_UNITS = 30;
export const MAX_TESTS = 30;
export const MAX_REMARKS = 300;
export const MAX_MATERIALS = 10;
export const MAX_MATERIAL_LENGTH = 300;
/** Attendance a tutor can record; cancelling a lesson is a separate step. */
export const MARKS = ["present", "late", "excused", "absent"] as const;

const text = (max: number) => z.string().trim().max(max);
const words = (max: number) => text(max).min(1);

/** What a tutor does in a class. Limits of time and scale depend on it. */
export const teachingSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("mark"),
    lesson: id,
    status: z.enum(MARKS),
    note: text(120),
    topic: text(200),
    remark: text(400).default(""),
    /** A unit that is finished with this lesson. */
    finished: id.nullable().default(null),
  }),
  z.object({ action: z.literal("agree"), lesson: id }),
  z.object({ action: z.literal("plan"), lesson: id, plan: words(120) }),
  z.object({
    action: z.literal("move"),
    lesson: id,
    plan: words(120),
    day,
    time,
    why: words(120),
  }),
  z.object({
    action: z.literal("cancel"),
    lesson: id,
    plan: words(120),
    why: words(120),
  }),
  z.object({
    action: z.literal("add"),
    day,
    time,
    plan: text(120).default(""),
    /** The missed lesson it makes up for. */
    makeupFor: id.nullable().default(null),
  }),
  z
    .object({
      action: z.literal("unit"),
      unit: id.nullable(),
      name: words(80),
      goal: words(200),
      from: z.number().int().min(1).max(MAX_ALL_LESSONS),
      to: z.number().int().min(1).max(MAX_ALL_LESSONS),
      materials: z.array(words(MAX_MATERIAL_LENGTH)).max(MAX_MATERIALS),
      done: z.boolean(),
    })
    .refine(({ from, to }) => from <= to),
  z.object({ action: z.literal("removeUnit"), unit: id }),
  z.object({
    action: z.literal("shiftUnit"),
    unit: id,
    by: z.literal([-1, 1]),
  }),
  z.object({
    action: z.literal("test"),
    test: id.nullable(),
    name: words(60),
    day: day.refine((value) => value <= todayInVietnam()),
    scores: z.array(z.number().min(0).max(10).multipleOf(0.5)).length(4),
  }),
  z.object({
    action: z.literal("remark"),
    good: text(400),
    improve: words(400),
    private: z.boolean(),
  }),
  z.object({ action: z.literal("place"), place: text(200) }),
]);
export type TeachingInput = z.infer<typeof teachingSchema>;
export const teachingRequestSchema = z.object({
  /** The version of the class the page showed. */
  revision: z.number().int().min(0),
  input: teachingSchema,
});

/** What a learner asks the tutor about one lesson. */
export const MAX_ASK_LENGTH = 200;
const ask = { lesson: id, text: words(MAX_ASK_LENGTH) };
export const learningSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("leave"), ...ask }),
  z.object({ action: z.literal("report"), ...ask }),
]);
export type LearningInput = z.infer<typeof learningSchema>;
export const learningRequestSchema = z.object({
  /** The version of the class the page showed. */
  revision: z.number().int().min(0),
  input: learningSchema,
});

/** Asks whether a time is free, before moving or adding a lesson. */
export const timeCheckSchema = z.object({
  /** The lesson that moves; it does not clash with itself. */
  lesson: id.nullable(),
  day,
  time,
});

export const holidaySchema = z
  .object({ name: z.string().trim().min(1).max(60), from: day, to: day })
  .refine(
    ({ from, to }) => from <= to && to <= addDays(from, MAX_HOLIDAY_DAYS - 1),
  );

const hours = z.array(z.enum(HOUR_KEYS)).max(HOUR_KEYS.length);

/** Free hours of a learner or tutor; `expected` is what the page showed. */
export const hoursSchema = z.object({
  hours: hours
    .min(1)
    .refine((list) => new Set(list).size === list.length)
    // Always stored in the order of the grid.
    .transform((list) => HOUR_KEYS.filter((key) => list.includes(key))),
  expected: hours,
});
