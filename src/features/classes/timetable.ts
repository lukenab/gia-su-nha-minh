/*
 * The timetable of a class: free hours, clashes and suggestions. Pure rules
 * without a database, shared by the server and the forms. Lessons happen in
 * Vietnam while the server runs in UTC, so every date here is built from the
 * fixed +07:00 offset (Vietnam has no summer time).
 */
import type { slotLabels } from "../../shared/lib/options.ts";

const MINUTE = 60_000;
const DAY = 86_400_000;
const VIETNAM = 7 * 60 * MINUTE;

/** Start times of the free-hours grid; each cell is one 90-minute lesson. */
export const START_TIMES = [
  "08:00",
  "09:45",
  "13:30",
  "15:15",
  "18:00",
  "19:45",
] as const;
export const CELL_MINUTES = 90;
/** Monday first, as calendars in Vietnam show it. 0 is Sunday. */
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0] as const;
/** Kept free before and after a lesson when either of the two is in person. */
export const TRAVEL_MINUTES = 30;
/** No timetable looks further ahead than this. */
const HORIZON_DAYS = 700;
const SUGGESTIONS = 3;

/** One weekly lesson: a weekday and a Vietnam start time. */
export type Slot = { weekday: number; time: string };
/** Whole days, both included, as yyyy-mm-dd. */
export type Holiday = { name: string; from: string; to: string };

/** A lesson already planned for the tutor or for the learner. */
export type BusyLesson = {
  at: number;
  minutes: number;
  online: boolean;
  /** Whose lesson it is; both when the pair already has a class. */
  tutor: boolean;
  learner: boolean;
  tutorName: string;
  learnerName: string;
};
export type Clash = {
  lesson: BusyLesson;
  side: "tutor" | "learner";
  /** No overlap, only too little time to travel. */
  travel: boolean;
};

/* ------------------------------ dates ------------------------------ */

export const lessonAt = (day: string, time: string) =>
  Date.parse(`${day}T${time}:00+07:00`);
const local = (at: number) => new Date(at + VIETNAM).toISOString();
export const dayOf = (at: number) => local(at).slice(0, 10);
export const timeOf = (at: number) => local(at).slice(11, 16);
export const addDays = (day: string, count: number) =>
  new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);
export const weekdayOf = (day: string) => new Date(day).getUTCDay();

export const holidayOn = (day: string, holidays: readonly Holiday[]) =>
  holidays.find((holiday) => day >= holiday.from && day <= holiday.to);

/* ---------------------------- free hours ---------------------------- */

export const hourKey = (slot: Slot) => `${slot.weekday}-${slot.time}`;
export const slotOfKey = (key: string): Slot => ({
  weekday: Number(key[0]),
  time: key.slice(2),
});
/** Every cell of the grid, in the order it is shown. */
export const HOUR_KEYS: string[] = WEEKDAYS.flatMap((weekday) =>
  START_TIMES.map((time) => hourKey({ weekday, time })),
);

/** The wider time slots used when the team looks for a tutor. */
export function wideSlots(hours: readonly string[]) {
  const found = new Set<string>();
  for (const { weekday, time } of hours.map(slotOfKey)) {
    const week = weekday === 0 || weekday === 6 ? "weekend" : "weekday";
    const part =
      time < "12:00" ? "morning" : time < "17:00" ? "afternoon" : "evening";
    found.add(`${week}_${part}`);
  }
  const order: (keyof typeof slotLabels)[] = [
    "weekday_morning",
    "weekday_afternoon",
    "weekday_evening",
    "weekend_morning",
    "weekend_afternoon",
    "weekend_evening",
  ];
  return order.filter((slot) => found.has(slot));
}

/** Cells of the grid that upcoming lessons already use. */
export function usedHours(
  lessons: readonly { at: number; minutes: number }[],
): string[] {
  const used = new Set<string>();
  for (const { at, minutes } of lessons) {
    const day = dayOf(at);
    for (const time of START_TIMES) {
      const start = lessonAt(day, time);
      if (at < start + CELL_MINUTES * MINUTE && at + minutes * MINUTE > start)
        used.add(hourKey({ weekday: weekdayOf(day), time }));
    }
  }
  return HOUR_KEYS.filter((key) => used.has(key));
}

/* ------------------------------ clashes ------------------------------ */

/**
 * The planned lesson that makes this time impossible, or null. A real
 * overlap is reported before a missing travel gap.
 */
export function findClash(
  busy: readonly BusyLesson[],
  at: number,
  minutes: number,
  online: boolean,
): Clash | null {
  const end = at + minutes * MINUTE;
  let travel: Clash | null = null;
  for (const lesson of busy) {
    const lessonEnd = lesson.at + lesson.minutes * MINUTE;
    const side = lesson.tutor ? "tutor" : "learner";
    if (at < lessonEnd && end > lesson.at)
      return { lesson, side, travel: false };
    // The same two people are already in the same place.
    const together = lesson.tutor && lesson.learner;
    const gap =
      together || (online && lesson.online) ? 0 : TRAVEL_MINUTES * MINUTE;
    if (!travel && at < lessonEnd + gap && end + gap > lesson.at)
      travel = { lesson, side, travel: true };
  }
  return travel;
}

/** How far ahead another time is looked for, and how many are offered. */
const NEAR_DAYS = 28;
const NEAR_TIMES = 3;

/**
 * The closest times to `wanted` that suit both people, in order of time. A
 * learner who has not chosen hours does not limit them.
 */
export function nearestTimes({
  busy,
  tutorHours,
  learnerHours,
  holidays,
  minutes,
  online,
  wanted,
  now,
}: {
  busy: readonly BusyLesson[];
  tutorHours: readonly string[];
  learnerHours: readonly string[];
  holidays: readonly Holiday[];
  minutes: number;
  online: boolean;
  wanted: number;
  now: number;
}): number[] {
  const slots = tutorHours
    .filter((key) => !learnerHours.length || learnerHours.includes(key))
    .map(slotOfKey);
  const found: number[] = [];
  for (let i = 0; i < NEAR_DAYS; i++) {
    const day = addDays(dayOf(now), i);
    if (holidayOn(day, holidays)) continue;
    for (const slot of slots) {
      if (slot.weekday !== weekdayOf(day)) continue;
      const at = lessonAt(day, slot.time);
      if (at > now && !findClash(busy, at, minutes, online)) found.push(at);
    }
  }
  return found
    .sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))
    .slice(0, NEAR_TIMES)
    .sort((a, b) => a - b);
}

/** Start times of the next `count` lessons, holidays left out. */
export function lessonSeries(
  slots: readonly Slot[],
  count: number,
  from: string,
  holidays: readonly Holiday[],
): number[] {
  const byTime = [...slots].sort((a, b) => a.time.localeCompare(b.time));
  const lessons: number[] = [];
  for (let i = 0; i < HORIZON_DAYS && lessons.length < count; i++) {
    const day = addDays(from, i);
    const weekday = weekdayOf(day);
    if (!byTime.some((slot) => slot.weekday === weekday)) continue;
    if (holidayOn(day, holidays)) continue;
    for (const slot of byTime)
      if (slot.weekday === weekday && lessons.length < count)
        lessons.push(lessonAt(day, slot.time));
  }
  return lessons;
}

/** Names of the holidays between the first and the last lesson. */
export function skippedHolidays(
  lessons: readonly number[],
  holidays: readonly Holiday[],
) {
  const first = lessons[0];
  const last = lessons.at(-1);
  if (first === undefined || last === undefined) return [];
  return holidays
    .filter(({ from, to }) => to >= dayOf(first) && from <= dayOf(last))
    .map((holiday) => holiday.name);
}

/* ---------------------------- suggestions ---------------------------- */

export type Exclusion =
  | { reason: "learner" | "tutor"; slot: Slot }
  | { reason: "clash"; slot: Slot; clash: Clash };
export type Suggestion = { slots: Slot[]; lessons: number[] };

type Wanted = {
  tutorHours: readonly string[];
  learnerHours: readonly string[];
  busy: readonly BusyLesson[];
  holidays: readonly Holiday[];
  perWeek: number;
  minutes: number;
  count: number;
  from: string;
  online: boolean;
};

/** Lower is better: the same hour first, then evenly spread days. */
function spread(slots: readonly Slot[]) {
  const days = slots
    .map((slot) => (slot.weekday + 6) % 7)
    .sort((a, b) => a - b);
  const gaps = days.map((day, i) =>
    i ? day - days[i - 1]! : 7 - days.at(-1)! + day,
  );
  const hours = new Set(slots.map((slot) => slot.time)).size;
  return (hours - 1) * 3 + Math.max(...gaps) - Math.min(...gaps);
}

/**
 * Up to three timetables in which every lesson is free for both sides, best
 * first, and why the other free hours were left out.
 */
export function suggestTimetables(wanted: Wanted): {
  suggestions: Suggestion[];
  excluded: Exclusion[];
} {
  const { busy, minutes, online, count, perWeek, from, holidays } = wanted;
  const tutor = new Set(wanted.tutorHours);
  const learner = new Set(wanted.learnerHours);
  const known = new Map<number, Clash | null>();
  const clashAt = (at: number) => {
    let clash = known.get(at);
    if (clash === undefined)
      known.set(at, (clash = findClash(busy, at, minutes, online)));
    return clash;
  };

  const usable: Slot[] = [];
  const excluded: Exclusion[] = [];
  for (const key of HOUR_KEYS) {
    if (!tutor.has(key) && !learner.has(key)) continue;
    const slot = slotOfKey(key);
    if (!learner.has(key)) excluded.push({ reason: "learner", slot });
    else if (!tutor.has(key)) excluded.push({ reason: "tutor", slot });
    else {
      // Lessons this hour gets in any timetable; the whole series is checked
      // again below.
      const weeks = Math.max(1, Math.floor(count / perWeek));
      const clash = lessonSeries([slot], weeks, from, holidays)
        .map(clashAt)
        .find(Boolean);
      if (clash) excluded.push({ reason: "clash", slot, clash });
      else usable.push(slot);
    }
  }

  const choices: { slots: Slot[]; score: number }[] = [];
  const choose = (start: number, slots: Slot[]) => {
    if (slots.length === perWeek) {
      choices.push({ slots, score: spread(slots) });
      return;
    }
    for (let i = start; i < usable.length; i++) {
      const next = usable[i]!;
      if (!slots.some((slot) => slot.weekday === next.weekday))
        choose(i + 1, [...slots, next]);
    }
  };
  choose(0, []);

  // Best scores first; within one score the timetable that ends earliest.
  const suggestions: Suggestion[] = [];
  for (const score of [...new Set(choices.map((c) => c.score))].sort(
    (a, b) => a - b,
  )) {
    if (suggestions.length >= SUGGESTIONS) break;
    suggestions.push(
      ...choices
        .filter((choice) => choice.score === score)
        .map(({ slots }) => ({
          slots,
          lessons: lessonSeries(slots, count, from, holidays),
        }))
        .filter(
          ({ lessons }) => lessons.length === count && !lessons.some(clashAt),
        )
        .sort((a, b) => a.lessons.at(-1)! - b.lessons.at(-1)!),
    );
  }
  return { suggestions: suggestions.slice(0, SUGGESTIONS), excluded };
}
