"use client";

import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import tutorStyles from "@/features/accounts/components/tutor.module.css";
import adminStyles from "@/features/admin/components/admin.module.css";
import {
  AlertIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
} from "@/features/admin/components/icons";
import { PageHeader } from "@/features/admin/components/ui";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { optionLabels } from "@/features/admin/i18n/format";
import { labelOf } from "@/shared/lib/options";

import { isPast, type Room, type RoomLesson } from "../room";
import { shortDate, span } from "../text";
import { addDays, dayOf, lessonAt, weekdayOf } from "../timetable";
import styles from "./room.module.css";

const STATES = ["done", "upcoming", "unmarked", "off"] as const;
type State = (typeof STATES)[number];
const ICONS = {
  done: CircleCheck,
  upcoming: ClockIcon,
  unmarked: AlertIcon,
  off: CloseIcon,
};

const stateOf = (lesson: RoomLesson, room: Room): State =>
  lesson.status === ""
    ? isPast(lesson, room)
      ? "unmarked"
      : "upcoming"
    : lesson.status === "present" || lesson.status === "late"
      ? "done"
      : "off";

/** The lessons of all running classes, one week at a time. */
export function TutorSchedule({ rooms, now }: { rooms: Room[]; now: number }) {
  const { classes, teaching } = useT();
  const labels = optionLabels(useAdminLocale());
  const t = teaching.schedule;
  const [week, setWeek] = useState(0);
  const today = dayOf(now);
  const monday = addDays(today, -((weekdayOf(today) + 6) % 7) + week * 7);
  const days = [0, 1, 2, 3, 4, 5, 6].map((day) => addDays(monday, day));
  const lessons = rooms
    .filter((room) => room.open)
    .flatMap((room) =>
      room.lessons
        .filter(({ at }) => days.includes(dayOf(at)))
        .map((lesson) => ({ room, lesson })),
    )
    .sort((a, b) => a.lesson.at - b.lesson.at);
  const date = (day = monday) => shortDate(lessonAt(day, "12:00"));
  const control = `${adminStyles.iconButton} ${adminStyles.headerControl}`;
  return (
    <>
      <PageHeader
        title={teaching.nav.schedule}
        description={
          <span role="status">
            {t.summary(date(), date(days[6]), lessons.length)}
          </span>
        }
        actions={
          <>
            <button
              type="button"
              className={control}
              aria-label={t.previous}
              onClick={() => setWeek(week - 1)}
            >
              <span className={tutorStyles.prev}>
                <ChevronRightIcon />
              </span>
            </button>
            <button
              type="button"
              className={styles.button}
              onClick={() => setWeek(0)}
            >
              {t.current}
            </button>
            <button
              type="button"
              className={control}
              aria-label={t.next}
              onClick={() => setWeek(week + 1)}
            >
              <ChevronRightIcon />
            </button>
          </>
        }
      />
      <ol className={tutorStyles.week}>
        {days.map((day) => {
          const own = lessons.filter(({ lesson }) => dayOf(lesson.at) === day);
          return (
            <li key={day} aria-current={day === today ? "date" : undefined}>
              <h2>
                {classes.weekdays[weekdayOf(day)]}
                <b>{date(day)}</b>
              </h2>
              <div>
                {own.map(({ room, lesson }) => {
                  const state = stateOf(lesson, room);
                  const Icon = ICONS[state];
                  return (
                    <Link
                      key={lesson.id}
                      className={tutorStyles.lesson}
                      data-state={state}
                      href={`/account/classes/${room.id}`}
                    >
                      <b>{span(lesson.at, room.minutes)}</b>
                      <span>{room.learner}</span>
                      <span>{labelOf(labels.goal, room.goal)}</span>
                      <span className={tutorStyles.state}>
                        <Icon size={15} />
                        {state === "upcoming" && lesson.leave
                          ? t.leave
                          : t[state]}
                      </span>
                    </Link>
                  );
                })}
                {!own.length && (
                  <span className={styles.hidden}>{t.nothing}</span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <ul
        className={`${styles.legend} ${tutorStyles.legend}`}
        aria-hidden="true"
      >
        {STATES.map((state) => (
          <li key={state}>
            <i data-state={state} />
            {t[state]}
          </li>
        ))}
      </ul>
    </>
  );
}
