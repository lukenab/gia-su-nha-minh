"use client";

import Link from "next/link";
import { useState } from "react";

import tutorStyles from "@/features/accounts/components/tutor.module.css";
import { PageHeader } from "@/features/admin/components/ui";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { optionLabels } from "@/features/admin/i18n/format";
import { labelOf } from "@/shared/lib/options";

import { heldLessons, plannedCount } from "../progress";
import { attendanceOf, nextLesson, tasksOf, type Room } from "../room";
import { scheduleText, shortTime } from "../text";
import classStyles from "./classes.module.css";
import { RoomEmpty, RoomPanel } from "./room-parts";
import { usePlace } from "./room-place";
import styles from "./room.module.css";

export type WaitingLearner = {
  id: string;
  name: string;
  goal: string;
  contact: { phone: string; email: string } | null;
};

export function TutorClasses({
  rooms,
  waiting,
}: {
  rooms: Room[];
  /** Agreed learners whose class is not open yet. */
  waiting: WaitingLearner[];
}) {
  const { teaching } = useT();
  const labels = optionLabels(useAdminLocale());
  const t = teaching.classes;
  const running = rooms.filter((room) => room.open);
  const ended = rooms.filter((room) => !room.open);
  const [seeEnded, setSeeEnded] = useState(false);
  const shown = seeEnded ? ended : running;
  const heads = [
    t.learner,
    t.schedule,
    t.progress,
    t.attendance,
    t.next,
    t.tasks,
  ];
  return (
    <>
      <PageHeader
        title={teaching.nav.classes}
        description={t.count(running.length)}
        actions={
          <div className={styles.segments} role="group" aria-label={t.view}>
            <button
              type="button"
              aria-pressed={!seeEnded}
              onClick={() => setSeeEnded(false)}
            >
              {t.open} {running.length}
            </button>
            <button
              type="button"
              aria-pressed={seeEnded}
              onClick={() => setSeeEnded(true)}
            >
              {t.ended} {ended.length}
            </button>
          </div>
        }
      />
      {!seeEnded && waiting.length > 0 && (
        <RoomPanel title={t.waiting} about={t.waitingHelp}>
          <ul className={styles.rows}>
            {waiting.map(({ id, name, goal, contact }) => (
              <li key={id}>
                <span className={styles.copy}>
                  <strong>{name}</strong>
                  <small>{labelOf(labels.goal, goal)}</small>
                  <small className={tutorStyles.contact}>
                    {contact ? (
                      <>
                        <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>
                          {contact.phone}
                        </a>
                        {" · "}
                        <a href={`mailto:${contact.email}`}>{contact.email}</a>
                      </>
                    ) : (
                      t.contactLocked
                    )}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </RoomPanel>
      )}
      {shown.length ? (
        <div className={tutorStyles.frame}>
          <table className={tutorStyles.table}>
            <thead>
              <tr>
                {heads.map((head) => (
                  <th key={head} scope="col">
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((room) => (
                <ClassRow key={room.id} room={room} />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        (seeEnded || !waiting.length) && (
          <section className={styles.panel}>
            <RoomEmpty title={seeEnded ? t.noEnded : teaching.home.noClass}>
              {seeEnded ? t.noEndedHelp : teaching.home.noClassHelp}
            </RoomEmpty>
          </section>
        )
      )}
    </>
  );
}

function ClassRow({ room }: { room: Room }) {
  const { classes, teaching } = useT();
  const labels = optionLabels(useAdminLocale());
  const place = usePlace(room);
  const t = teaching.classes;
  const { rate } = attendanceOf(room.lessons);
  const held = heldLessons(room.lessons).length;
  const planned = plannedCount(room.lessons);
  const next = room.open ? nextLesson(room) : undefined;
  const tasks = tasksOf(room).length;
  return (
    <tr>
      <td>
        <Link href={`/account/classes/${room.id}`}>{room.learner}</Link>
        <small>
          {[labelOf(labels.goal, room.goal), room.target]
            .filter(Boolean)
            .join(" · ")}
        </small>
      </td>
      <td>
        {scheduleText(room.slots, room.minutes, classes)}
        <small>{place}</small>
      </td>
      <td data-label={t.progress}>
        <span className={classStyles.progress}>
          {classes.progress(held, planned)}
          <span className={classStyles.bar} aria-hidden="true">
            <i style={{ width: `${planned ? (held / planned) * 100 : 0}%` }} />
          </span>
        </span>
      </td>
      <td data-label={t.attendance}>
        {rate === null ? classes.noAttendance : `${rate}%`}
      </td>
      <td data-label={t.next}>
        {next ? shortTime(next.at, classes) : t.noNext}
      </td>
      <td data-label={t.tasks}>
        {tasks ? (
          <span className={`${classStyles.tag} ${classStyles.attention}`}>
            {t.taskCount(tasks)}
          </span>
        ) : (
          <span className={styles.sub}>{t.none}</span>
        )}
      </td>
    </tr>
  );
}
