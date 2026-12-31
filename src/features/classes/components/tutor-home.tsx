"use client";

import Link from "next/link";

import tutorStyles from "@/features/accounts/components/tutor.module.css";
import {
  AlertIcon,
  CalendarIcon,
  InfoIcon,
} from "@/features/admin/components/icons";
import { PageHeader } from "@/features/admin/components/ui";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { optionLabels } from "@/features/admin/i18n/format";
import { labelOf } from "@/shared/lib/options";

import {
  contentOf,
  isPast,
  isToday,
  tasksOf,
  type Room,
  type RoomLesson,
  type RoomTask,
} from "../room";
import { dayText, shortDay, shortTime, span } from "../text";
import { dayOf, weekdayOf } from "../timetable";
import classStyles from "./classes.module.css";
import { useRoomForms } from "./room-forms";
import { RoomEmpty, RoomPanel } from "./room-parts";
import { EnterRoom, usePlace } from "./room-place";
import styles from "./room.module.css";

/** Lessons listed after the next one. */
const SHOWN = 4;
const ICONS = { mark: AlertIcon, leave: CalendarIcon, report: InfoIcon };

const partsOf = (at: number) => {
  const [, month, day] = dayOf(at).split("-").map(Number);
  return { month: month ?? 1, day: day ?? 1 };
};

/** What the tutor does next: the coming lesson, tasks and later lessons. */
export function TutorHome({ rooms, now }: { rooms: Room[]; now: number }) {
  const { classes, teaching } = useT();
  const t = teaching.home;
  const { open, forms } = useRoomForms();
  const running = rooms.filter((room) => room.open);
  const tasks = running
    .flatMap((room) => tasksOf(room).map((task) => ({ room, task })))
    .sort((a, b) => a.task.lesson.at - b.task.lesson.at);
  const coming = running
    .flatMap((room) =>
      room.lessons
        .filter((lesson) => !isPast(lesson, room))
        .map((lesson) => ({ room, lesson })),
    )
    .sort((a, b) => a.lesson.at - b.lesson.at);
  const next = coming[0];

  const about = ({ kind, lesson }: RoomTask) =>
    kind === "mark"
      ? shortTime(lesson.at, classes)
      : kind === "leave"
        ? `${shortDay(lesson.at, classes)} · ${lesson.leave}`
        : lesson.report;
  const label = {
    mark: teaching.lessons.mark,
    leave: t.answer,
    report: t.review,
  };

  return (
    <>
      <PageHeader
        title={teaching.nav.home}
        description={t.summary(dayText(now, classes), tasks.length)}
      />
      {next ? (
        <Hero {...next} now={now} />
      ) : (
        !running.length && (
          <RoomPanel title={t.noClass} about={t.noClassHelp}>
            <div className={styles.empty}>
              <Link className={styles.button} href="/account/profile">
                {t.chooseHours}
              </Link>
            </div>
          </RoomPanel>
        )
      )}
      {running.length > 0 && (
        <div className={tutorStyles.columns}>
          <RoomPanel title={t.tasks}>
            {tasks.length ? (
              <ul className={styles.rows}>
                {tasks.map(({ room, task }) => {
                  const Icon = ICONS[task.kind];
                  const title = t[task.kind](task.lesson.number);
                  return (
                    <li key={task.lesson.id}>
                      <span
                        className={tutorStyles.taskIcon}
                        data-kind={task.kind}
                      >
                        <Icon />
                      </span>
                      <span className={styles.copy}>
                        <strong>{title}</strong>
                        <small>
                          {room.learner} · {about(task)}
                        </small>
                      </span>
                      <button
                        type="button"
                        className={`${styles.button} ${styles.small}`}
                        aria-label={`${label[task.kind]}: ${title}, ${room.learner}`}
                        onClick={() =>
                          open(room, {
                            kind: task.kind === "leave" ? "leave" : "mark",
                            lesson: task.lesson,
                          })
                        }
                      >
                        {label[task.kind]}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <RoomEmpty title={t.noTasks}>{t.noTasksHelp}</RoomEmpty>
            )}
          </RoomPanel>
          <RoomPanel title={t.upcoming}>
            {coming.length > 1 ? (
              <ul className={styles.rows}>
                {coming.slice(1, SHOWN + 1).map(({ room, lesson }) => {
                  const { day, month } = partsOf(lesson.at);
                  return (
                    <li key={lesson.id}>
                      <span className={styles.number}>
                        <b>{day}</b>
                        {t.monthShort(month)}
                      </span>
                      <span className={styles.copy}>
                        <strong>{room.learner}</strong>
                        <small>
                          {classes.weekdays[weekdayOf(dayOf(lesson.at))]} ·{" "}
                          {span(lesson.at, room.minutes)}
                        </small>
                      </span>
                      {lesson.leave && (
                        <span
                          className={`${classStyles.tag} ${classStyles.attention}`}
                        >
                          {t.leaveAsked}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <RoomEmpty title={t.noUpcoming}>{t.noUpcomingHelp}</RoomEmpty>
            )}
            <Link className={styles.link} href="/account/schedule">
              {t.seeSchedule}
            </Link>
          </RoomPanel>
        </div>
      )}
      {forms}
    </>
  );
}

function Hero({
  room,
  lesson,
  now,
}: {
  room: Room;
  lesson: RoomLesson;
  now: number;
}) {
  const { classes, teaching } = useT();
  const labels = optionLabels(useAdminLocale());
  const place = usePlace(room);
  const t = teaching.home;
  const { day, month } = partsOf(lesson.at);
  const content = contentOf(room, lesson);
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
        <h2>
          {room.learner}, {labelOf(labels.goal, room.goal)}
        </h2>
        <p>
          <span className={styles.hidden}>
            {shortDay(lesson.at, classes)},{" "}
          </span>
          {span(lesson.at, room.minutes)} · {place}
        </p>
        {content && <p>{t.content(content)}</p>}
      </div>
      <div className={tutorStyles.actions}>
        <EnterRoom room={room} />
        <Link className={styles.button} href={`/account/classes/${room.id}`}>
          {t.seeClass}
        </Link>
      </div>
    </section>
  );
}
