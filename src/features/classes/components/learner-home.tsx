"use client";

import Link from "next/link";

import tutorStyles from "@/features/accounts/components/tutor.module.css";
import { PageHeader } from "@/features/admin/components/ui";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { optionLabels } from "@/features/admin/i18n/format";
import { formatDate } from "@/shared/lib/format";
import { labelOf } from "@/shared/lib/options";

import { heldLessons, plannedCount } from "../progress";
import {
  attendanceOf,
  averageOf,
  contentOf,
  currentUnit,
  heldInUnit,
  isPast,
  type Room,
} from "../room";
import { dayText } from "../text";
import { useClassHref } from "./class-href";
import { ComingLesson, LessonHero } from "./coming-lesson";
import { RemarkText, RoomEmpty, RoomPanel, useScore } from "./room-parts";
import { EnterRoom, usePlace } from "./room-place";
import styles from "./room.module.css";

/** Lessons listed after the next one. */
const SHOWN = 3;

/** First page of a learner: the next lesson and how the class is going. */
export function LearnerHome({
  room,
  tutor,
  now,
}: {
  room: Room;
  tutor: string;
  now: number;
}) {
  const { classes, teaching, learning } = useT();
  const labels = optionLabels(useAdminLocale());
  const t = learning.home;
  const place = usePlace(room);
  const { withClass } = useClassHref();
  const coming = room.open
    ? room.lessons.filter((lesson) => !isPast(lesson, room))
    : [];
  const [next, ...later] = coming;
  const remark = room.remarks[0];
  const titleOf = (lesson: (typeof coming)[number]) =>
    contentOf(room, lesson) || teaching.lessons.noContent;
  const link = (path: string, label: string) => (
    <Link className={styles.link} href={withClass(path)}>
      {label}
    </Link>
  );

  return (
    <>
      <PageHeader
        title={learning.nav.home}
        description={dayText(now, classes)}
      />
      {next && (
        <LessonHero
          room={room}
          lesson={next}
          now={now}
          title={titleOf(next)}
          about={[place, tutor].filter(Boolean).join(" · ")}
        >
          <EnterRoom room={room} />
        </LessonHero>
      )}
      {!room.open && (
        <section className={`${tutorStyles.hero} ${tutorStyles.ended}`}>
          <div className={tutorStyles.heroCopy}>
            <p>{t.ended}</p>
            <h2>{learning.with(labelOf(labels.goal, room.goal), tutor)}</h2>
            <p>{t.endedHelp}</p>
          </div>
          <div className={tutorStyles.actions}>
            <Link
              className={`${styles.button} ${styles.primary}`}
              href={withClass("/account/results")}
            >
              {t.seeResults}
            </Link>
          </div>
        </section>
      )}
      <div className={tutorStyles.columns}>
        <div>
          <RoomPanel
            title={t.remark}
            about={
              remark &&
              [tutor, formatDate(remark.at)].filter(Boolean).join(", ")
            }
          >
            {remark ? (
              <>
                <RemarkText remark={remark} />
                {link("/account/results", t.seeRemarks)}
              </>
            ) : (
              <RoomEmpty title={teaching.remarks.empty}>
                {teaching.remarks.emptyHelp}
              </RoomEmpty>
            )}
          </RoomPanel>
          {room.open && (
            <RoomPanel title={t.unit}>
              <Unit room={room} />
              {room.units.length > 0 &&
                link("/account/syllabus", t.seeSyllabus)}
            </RoomPanel>
          )}
        </div>
        <div>
          <Summary room={room} />
          {room.open && (
            <RoomPanel title={teaching.home.upcoming}>
              {later.length ? (
                <ul className={styles.rows}>
                  {later.slice(0, SHOWN).map((lesson) => (
                    <ComingLesson
                      key={lesson.id}
                      room={room}
                      lesson={lesson}
                      title={titleOf(lesson)}
                    />
                  ))}
                </ul>
              ) : (
                <RoomEmpty title={teaching.lessons.noUpcoming} />
              )}
              {link("/account/schedule", t.seeSchedule)}
            </RoomPanel>
          )}
        </div>
      </div>
    </>
  );
}

function Unit({ room }: { room: Room }) {
  const { teaching, learning } = useT();
  const t = learning.home;
  const unit = currentUnit(room);
  if (!unit)
    return room.units.length ? (
      <p>{t.unitsDone}</p>
    ) : (
      <RoomEmpty title={t.noUnit}>{teaching.syllabus.emptyView}</RoomEmpty>
    );
  const total = unit.to - unit.from + 1;
  const held = Math.min(heldInUnit(room, unit), total);
  return (
    <div className={tutorStyles.unit}>
      <h3>{unit.name}</h3>
      <p>{unit.goal}</p>
      <small>{t.unitProgress(held, total)}</small>
      <div className={tutorStyles.bar} aria-hidden="true">
        <i style={{ width: `${(held / total) * 100}%` }} />
      </div>
    </div>
  );
}

function Summary({ room }: { room: Room }) {
  const t = useT().learning.home;
  const score = useScore(room.scale);
  const { rate } = attendanceOf(room.lessons);
  const test = room.tests.at(-1);
  return (
    <RoomPanel title={t.summary}>
      <dl className={tutorStyles.summary}>
        {[
          [
            t.held,
            t.lessons(
              heldLessons(room.lessons).length,
              plannedCount(room.lessons),
            ),
          ],
          [t.attendance, rate === null ? t.none : `${rate}%`],
          [t.score, test ? score(averageOf(test.scores, room.scale)) : t.none],
          [t.target, room.target],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </RoomPanel>
  );
}
