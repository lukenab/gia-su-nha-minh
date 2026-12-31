/* Timetable values as text in the admin language. */
import type { AdminMessages } from "../admin/i18n/messages/index.ts";
import type { ClassWarning } from "./progress.ts";

import { formatDate } from "../../shared/lib/format.ts";
import {
  TRAVEL_MINUTES,
  dayOf,
  lessonAt,
  timeOf,
  weekdayOf,
  type Clash,
  type Exclusion,
  type Slot,
} from "./timetable.ts";

type Messages = AdminMessages["classes"];

export const span = (at: number, minutes: number) =>
  `${timeOf(at)}–${timeOf(at + minutes * 60_000)}`;

/** "Thứ 6, 08/01/2027" */
export const dayText = (at: number, t: Messages) =>
  `${t.weekdays[weekdayOf(dayOf(at))]}, ${formatDate(at)}`;

/** "Thứ 6, 08/01/2027 · 19:45–21:15" */
export const lessonText = (at: number, minutes: number, t: Messages) =>
  `${dayText(at, t)} · ${span(at, minutes)}`;

/** "08/01" */
export const shortDate = (at: number) => formatDate(at).slice(0, 5);

/** "Thứ 6, 08/01" */
export const shortDay = (at: number, t: Messages) =>
  `${t.weekdays[weekdayOf(dayOf(at))]}, ${shortDate(at)}`;

/** "Thứ 6, 08/01 · 19:45" */
export const shortTime = (at: number, t: Messages) =>
  `${shortDay(at, t)} · ${timeOf(at)}`;

/** "Thứ 3, Thứ 6 · 18:00–19:30", or each day with its own hour. */
export function scheduleText(
  slots: readonly Slot[],
  minutes: number,
  t: Messages,
) {
  const first = slots[0];
  if (!first) return "";
  if (slots.every((slot) => slot.time === first.time))
    return `${slots.map((slot) => t.weekdays[slot.weekday]).join(", ")} · ${span(
      // Any day will do: only the hours are shown.
      lessonAt("2027-01-01", first.time),
      minutes,
    )}`;
  return slots
    .map((slot) => `${t.weekdays[slot.weekday]} · ${slot.time}`)
    .join(", ");
}

export function clashText({ lesson, side, travel }: Clash, t: Messages) {
  const when = `${span(lesson.at, lesson.minutes)}, ${dayText(lesson.at, t)}`;
  return (
    (travel ? t.reason.travel(TRAVEL_MINUTES) : "") +
    (side === "tutor"
      ? t.reason.teaches(lesson.tutorName, lesson.learnerName, when)
      : t.reason.studies(lesson.learnerName, lesson.tutorName, when))
  );
}

/** Free hours that were left out, grouped by the reason. */
export function excludedText(
  excluded: readonly Exclusion[],
  names: { learnerName: string; tutorName: string },
  t: Messages,
) {
  const groups = new Map<string, string[]>();
  for (const item of excluded) {
    const reason =
      item.reason === "clash"
        ? clashText(item.clash, t)
        : item.reason === "learner"
          ? t.reason.notFree(names.learnerName)
          : t.reason.notTeaching(names.tutorName);
    const hour = `${t.weekdays[item.slot.weekday]} · ${item.slot.time}`;
    groups.set(reason, [...(groups.get(reason) ?? []), hour]);
  }
  return [...groups].map(([reason, hours]) => ({
    reason,
    hours: hours.join(", "),
  }));
}

export const warningText = (warning: ClassWarning, t: Messages) =>
  warning.kind === "unmarked"
    ? t.warning.unmarked(warning.count)
    : t.warning.absentTwice;
