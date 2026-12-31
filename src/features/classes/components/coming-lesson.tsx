"use client";

import type { ReactNode } from "react";

import tutorStyles from "@/features/accounts/components/tutor.module.css";
import { useT } from "@/features/admin/i18n/client";

import { isToday, type Room, type RoomLesson } from "../room";
import { shortDay, span } from "../text";
import { dayOf, weekdayOf } from "../timetable";
import styles from "./room.module.css";

type Shown = { room: Room; lesson: RoomLesson; title: string };

const partsOf = (at: number) => {
  const [, month, day] = dayOf(at).split("-").map(Number);
  return { month: month ?? 1, day: day ?? 1 };
};

/** The next lesson, at the top of the first page. */
export function LessonHero({
  room,
  lesson,
  title,
  about,
  note,
  now,
  children,
}: Shown & {
  /** Where it is, and with whom. */
  about: string;
  note?: string;
  now: number;
  children: ReactNode;
}) {
  const { classes, teaching } = useT();
  const t = teaching.home;
  const { day, month } = partsOf(lesson.at);
  const kind = isToday(lesson.at, now) ? t.today : t.next;
  return (
    <section className={tutorStyles.hero} aria-label={kind}>
      <div className={tutorStyles.calendar} aria-hidden="true">
        <span>{classes.weekdays[weekdayOf(dayOf(lesson.at))]}</span>
        <b>{day}</b>
        {t.month(month)}
      </div>
      <div className={tutorStyles.heroCopy}>
        <p>
          {kind} · {t.of(lesson.number, room.lessons.length)}
        </p>
        <h2>{title}</h2>
        <p>
          <span className={styles.hidden}>
            {shortDay(lesson.at, classes)},{" "}
          </span>
          {span(lesson.at, room.minutes)} · {about}
        </p>
        {note && <p>{note}</p>}
      </div>
      <div className={tutorStyles.actions}>{children}</div>
    </section>
  );
}

/** A later lesson in a list. */
export function ComingLesson({
  room,
  lesson,
  title,
  children,
}: Shown & { children?: ReactNode }) {
  const { classes, teaching } = useT();
  const { day, month } = partsOf(lesson.at);
  return (
    <li>
      <span className={styles.number}>
        <b>{day}</b>
        {teaching.home.monthShort(month)}
      </span>
      <span className={styles.copy}>
        <strong>{title}</strong>
        <small>
          {classes.weekdays[weekdayOf(dayOf(lesson.at))]} ·{" "}
          {span(lesson.at, room.minutes)}
        </small>
      </span>
      {children}
    </li>
  );
}
