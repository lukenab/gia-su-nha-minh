"use client";

import { ArrowDown, ArrowUp, Check, ExternalLink } from "lucide-react";
import { useState, type ReactNode } from "react";

import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { formatDate } from "@/shared/lib/format";

import type { LearningInput } from "../validation";
import type { RoomForm } from "./room-forms";

import {
  attendanceOf,
  averageOf,
  canAskLeave,
  canMark,
  canReport,
  contentOf,
  currentUnit,
  heldInUnit,
  isPast,
  isToday,
  targetBand,
  waitsForAnswer,
  type Room,
  type RoomLesson,
  type RoomRemark,
} from "../room";
import { scheduleText, shortDate, shortDay, span } from "../text";
import { lessonAt } from "../timetable";
import { isWebLink } from "../validation";
import classStyles from "./classes.module.css";
import styles from "./room.module.css";
import { LessonTag } from "./tags";

/** Opens a form; without it the class can only be read. */
type Open = (form: RoomForm) => void;
/** The learner's own view: other words, and requests instead of changes. */
type Asking = {
  /** Missing once the class has ended. */
  onAsk?: (action: LearningInput["action"], lesson: RoomLesson) => void;
};

const small = `${styles.button} ${styles.small}`;
const quiet = `${small} ${styles.quiet}`;
/** Lessons shown before "show more". */
const SOON = 3;
const RECENT = 5;

export function RoomPanel({
  title,
  about,
  action,
  children,
}: {
  title: string;
  about?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className={styles.panel}>
      <div className={styles.panelHead}>
        <div>
          <h2>{title}</h2>
          {about && <p>{about}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function RoomEmpty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className={styles.empty}>
      <strong>{title}</strong>
      {children}
    </div>
  );
}

/* ------------------------------ lessons ------------------------------ */

export function AttendancePanel({ room }: { room: Room }) {
  const { classes, teaching } = useT();
  const { counts, held, joined, rate } = attendanceOf(room.lessons);
  const kinds = Object.entries(counts) as [keyof typeof counts, number][];
  return (
    <section className={`${styles.panel} ${styles.attendance}`}>
      <div>
        <h2>{teaching.lessons.attendance}</h2>
        <strong>{rate === null ? classes.noAttendance : `${rate}%`}</strong>
        <p>{teaching.lessons.joined(joined, held)}</p>
      </div>
      <div>
        <div className={styles.stack} aria-hidden="true">
          {kinds.map(
            ([kind, count]) =>
              count > 0 && (
                <i
                  key={kind}
                  className={styles[kind]}
                  style={{ flex: count }}
                />
              ),
          )}
        </div>
        <ul className={styles.counts}>
          {kinds.map(([kind, count]) => (
            <li key={kind}>
              <i className={styles[kind]} aria-hidden="true" />
              {classes.detail.status[kind]} <b>{count}</b>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function LessonRow({
  room,
  lesson,
  onOpen,
  learner,
}: {
  room: Room;
  lesson: RoomLesson;
  onOpen?: Open;
  learner?: Asking;
}) {
  const { classes, teaching, learning } = useT();
  const t = teaching.lessons;
  const own = learning.lessons;
  const { status } = lesson;
  const past = isPast(lesson, room);
  const asks = waitsForAnswer(lesson, room.readAt);
  const missed = status === "excused" || status === "absent";
  const about = [
    `${shortDay(lesson.at, classes)} · ${span(lesson.at, room.minutes)}`,
    lesson.movedFrom ? t.movedFrom(shortDate(lesson.movedFrom)) : "",
    lesson.makeupFor ? t.makeupFor(shortDate(lesson.makeupFor)) : "",
    lesson.why,
    lesson.note,
  ].filter(Boolean);
  const action = (label: string, onClick: () => void, look: string) => (
    <button
      type="button"
      className={look}
      aria-label={t.of(label, lesson.number)}
      onClick={onClick}
    >
      {label}
    </button>
  );
  const button = (label: string, form: RoomForm, look = small) =>
    action(label, () => onOpen?.(form), look);
  const onAsk = learner?.onAsk;
  return (
    <li
      className={
        status === "" && isToday(lesson.at, room.readAt)
          ? styles.today
          : undefined
      }
    >
      <span className={styles.number}>
        {t.short}
        <b>{lesson.number}</b>
      </span>
      <span className={styles.copy}>
        <strong>
          {status === "cancelled"
            ? t.cancelled
            : contentOf(room, lesson) || t.noContent}
        </strong>
        <small>{about.join(" · ")}</small>
        {lesson.leave && status === "" && (
          <small className={styles.flag}>
            {(learner ? own.asked : t.leave)(lesson.leave)}
          </small>
        )}
        {lesson.report && (
          <small className={styles.flag}>
            {(learner ? own.reported : t.report)(lesson.report)}
          </small>
        )}
      </span>
      <span className={styles.actions}>
        {past ? (
          <LessonTag status={status} t={classes} />
        ) : lesson.leaveAgreed ? (
          <span className={`${classStyles.tag} ${classStyles.info}`}>
            {t.agreed}
          </span>
        ) : (
          learner &&
          lesson.leave && (
            <span className={`${classStyles.tag} ${classStyles.attention}`}>
              {own.waiting}
            </span>
          )
        )}
        {onAsk &&
          canAskLeave(lesson, room.readAt) &&
          action(own.leave, () => onAsk("leave", lesson), quiet)}
        {onAsk &&
          canReport(lesson) &&
          action(own.report, () => onAsk("report", lesson), quiet)}
        {onOpen &&
          status === "" &&
          canMark(lesson, room.readAt) &&
          button(
            t.mark,
            { kind: "mark", lesson },
            `${small} ${styles.primary}`,
          )}
        {onOpen && asks && button(t.answer, { kind: "leave", lesson })}
        {onOpen && missed && button(t.makeup, { kind: "makeup", lesson })}
        {onOpen &&
          status !== "cancelled" &&
          !asks &&
          button(
            t.edit,
            status === "" ? { kind: "edit", lesson } : { kind: "mark", lesson },
            quiet,
          )}
      </span>
    </li>
  );
}

export function LessonsPanel({
  room,
  onOpen,
  learner,
}: {
  room: Room;
  onOpen?: Open;
  learner?: Asking;
}) {
  const { classes, teaching, learning } = useT();
  const t = teaching.lessons;
  const [filter, setFilter] = useState<"all" | "upcoming" | "missed">("all");
  const [allSoon, setAllSoon] = useState(false);
  const [allPast, setAllPast] = useState(false);
  const upcoming = room.lessons.filter((lesson) => !isPast(lesson, room));
  const past = room.lessons.filter((lesson) => isPast(lesson, room)).reverse();
  const missed = past.filter(
    ({ status }) => status !== "" && status !== "present",
  );

  const group = (title: string, list: RoomLesson[]) => (
    <>
      <h3 className={styles.group}>{title}</h3>
      <ul className={`${styles.rows} ${styles.lessons}`}>
        {list.map((lesson) => (
          <LessonRow
            key={lesson.id}
            room={room}
            lesson={lesson}
            onOpen={onOpen}
            learner={learner}
          />
        ))}
      </ul>
    </>
  );
  const more = (count: number, show: () => void) => (
    <button type="button" className={styles.link} onClick={show}>
      {t.more(count)}
    </button>
  );
  const soon =
    filter === "upcoming" || allSoon ? upcoming : upcoming.slice(0, SOON);
  const recent = allPast ? past : past.slice(0, RECENT);
  return (
    <RoomPanel
      title={t.title}
      about={scheduleText(room.slots, room.minutes, classes)}
      action={
        onOpen && (
          <button
            type="button"
            className={small}
            onClick={() => onOpen({ kind: "add" })}
          >
            {t.add}
          </button>
        )
      }
    >
      <div
        className={`${styles.segments} ${styles.filter}`}
        role="group"
        aria-label={t.filter}
      >
        {(
          [
            ["all", t.all],
            ["upcoming", t.upcoming],
            ["missed", t.missed(missed.length)],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {filter !== "missed" &&
        (upcoming.length ? (
          <>
            {group(t.upcoming, soon)}
            {upcoming.length > soon.length &&
              more(upcoming.length - soon.length, () => setAllSoon(true))}
          </>
        ) : (
          filter === "upcoming" && <RoomEmpty title={t.noUpcoming} />
        ))}
      {filter === "all" &&
        (past.length ? (
          <>
            {group(t.past, recent)}
            {past.length > recent.length &&
              more(past.length - recent.length, () => setAllPast(true))}
          </>
        ) : (
          <RoomEmpty title={t.noPast} />
        ))}
      {filter === "missed" &&
        (missed.length ? (
          group(t.missedGroup, missed)
        ) : (
          <RoomEmpty title={t.noMissed}>
            {learner ? learning.lessons.noMissedHelp : t.noMissedHelp}
          </RoomEmpty>
        ))}
    </RoomPanel>
  );
}

/* ------------------------------ syllabus ------------------------------ */

export function SyllabusPanel({
  room,
  onOpen,
  onShift,
  busy = false,
}: {
  room: Room;
  onOpen?: Open;
  onShift?: (unit: string, by: -1 | 1) => void;
  busy?: boolean;
}) {
  const t = useT().teaching.syllabus;
  const { newTab } = useT().teaching.account;
  const { units } = room;
  const now = currentUnit(room);
  return (
    <RoomPanel
      title={t.title}
      about={
        units.length > 0 &&
        t.summary(
          room.target,
          units.filter((unit) => unit.done).length,
          units.length,
        )
      }
      action={
        onOpen && (
          <button
            type="button"
            className={small}
            onClick={() => onOpen({ kind: "unit", unit: null })}
          >
            {t.add}
          </button>
        )
      }
    >
      {units.length ? (
        <ol className={styles.units}>
          {units.map((unit, index) => (
            <li
              key={unit.id}
              data-state={unit.done ? "done" : unit === now ? "now" : "later"}
            >
              <span className={styles.step} aria-hidden="true">
                {unit.done ? <Check size={15} strokeWidth={2.4} /> : index + 1}
              </span>
              <div>
                <h3>{unit.name}</h3>
                <p>{unit.goal}</p>
                <small>
                  {t.lessons(unit.from, unit.to)} ·{" "}
                  {unit.done
                    ? t.done
                    : unit === now
                      ? t.current(
                          heldInUnit(room, unit),
                          unit.to - unit.from + 1,
                        )
                      : t.later}
                </small>
                {unit.materials.length > 0 && (
                  <ul className={styles.materials}>
                    {unit.materials.map((material, i) => (
                      <li key={i}>
                        {isWebLink(material) ? (
                          <>
                            <ExternalLink size={14} aria-hidden="true" />
                            <a
                              href={material}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {material.replace(/^https?:\/\/(www\.)?/, "")}
                              <span className={styles.hidden}> {newTab}</span>
                            </a>
                          </>
                        ) : (
                          material
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {onOpen && (
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.arrow}
                    aria-label={t.up(index + 1)}
                    disabled={busy || index === 0}
                    onClick={() => onShift?.(unit.id, -1)}
                  >
                    <ArrowUp size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={styles.arrow}
                    aria-label={t.down(index + 1)}
                    disabled={busy || index === units.length - 1}
                    onClick={() => onShift?.(unit.id, 1)}
                  >
                    <ArrowDown size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={small}
                    aria-label={t.editOf(unit.name)}
                    onClick={() => onOpen({ kind: "unit", unit })}
                  >
                    {t.edit}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <RoomEmpty title={t.empty}>
          {onOpen ? t.emptyHelp : t.emptyView}
        </RoomEmpty>
      )}
    </RoomPanel>
  );
}

/* ------------------------------- scores ------------------------------- */

/** IELTS bands are always written with a point, other scores as usual. */
export function useScore(scale: number) {
  const locale = useAdminLocale();
  return (value: number) =>
    scale === 9 || locale === "en"
      ? String(value)
      : String(value).replace(".", ",");
}

const dayDate = (day: string) => shortDate(lessonAt(day, "12:00"));

export function ScoresPanel({ room, onOpen }: { room: Room; onOpen?: Open }) {
  const t = useT().teaching.scores;
  const { tests, scale } = room;
  const score = useScore(scale);
  const first = tests[0];
  const last = tests.at(-1);
  const goal = targetBand(room);
  const place = (value: number) => `${(value / scale) * 100}%`;
  return (
    <>
      {first && last && first !== last && (
        <RoomPanel
          title={t.progress}
          about={t.compare(
            t.test(first.name, dayDate(first.day)),
            t.test(last.name, dayDate(last.day)),
          )}
        >
          <dl className={styles.totals}>
            <div>
              <dt>{t.now}</dt>
              <dd>{score(averageOf(last.scores, scale))}</dd>
            </div>
            <div>
              <dt>{t.first}</dt>
              <dd>{score(averageOf(first.scores, scale))}</dd>
            </div>
            {goal !== null && (
              <div>
                <dt>{t.target}</dt>
                <dd>{score(goal)}</dd>
              </div>
            )}
          </dl>
          <ul className={styles.skills}>
            {t.skills.map((skill, index) => {
              const from = first.scores[index] ?? 0;
              const to = last.scores[index] ?? 0;
              const change = to - from;
              return (
                <li key={skill}>
                  <span aria-hidden="true">{skill}</span>
                  <span className={styles.track} aria-hidden="true">
                    {goal !== null && (
                      <i
                        className={styles.goal}
                        style={{ left: place(goal) }}
                      />
                    )}
                    <i
                      className={styles.change}
                      style={{
                        left: place(Math.min(from, to)),
                        width: place(Math.abs(change)),
                      }}
                    />
                    <i className={styles.dot} style={{ left: place(from) }} />
                    <i className={styles.dot} style={{ left: place(to) }} />
                  </span>
                  <span>
                    <span className={styles.hidden}>
                      {t.change(skill, score(from), score(to))}
                    </span>
                    <span aria-hidden="true">
                      {score(from)} → <b>{score(to)}</b>{" "}
                      <small
                        className={
                          change > 0 ? styles.up : change < 0 ? styles.down : ""
                        }
                      >
                        {change > 0 ? "+" : change < 0 ? "−" : "="}
                        {change !== 0 && score(Math.abs(change))}
                      </small>
                    </span>
                  </span>
                </li>
              );
            })}
            <li aria-hidden="true">
              <span />
              <span className={styles.axis}>
                {[0, 1, 2, 3].map((tick) => (
                  <span key={tick}>
                    {score(Math.round((tick * scale * 10) / 3) / 10)}
                  </span>
                ))}
              </span>
              <span />
            </li>
          </ul>
          <ul className={styles.legend} aria-hidden="true">
            <li>
              <i className={styles.firstDot} />
              {t.firstDot}
            </li>
            <li>
              <i className={styles.lastDot} />
              {t.lastDot}
            </li>
            {goal !== null && (
              <li>
                <i className={styles.goalLine} />
                {t.target}
              </li>
            )}
            <li>{t.scale(scale)}</li>
          </ul>
        </RoomPanel>
      )}
      <RoomPanel
        title={t.table}
        about={scale === 9 ? t.ielts : t.mean(scale)}
        action={
          onOpen && (
            <button
              type="button"
              className={small}
              onClick={() => onOpen({ kind: "test", test: null })}
            >
              {t.add}
            </button>
          )
        }
      >
        {tests.length ? (
          <div className={styles.scroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{t.name}</th>
                  {t.skills.map((skill) => (
                    <th key={skill} scope="col">
                      {skill}
                    </th>
                  ))}
                  <th scope="col">{t.total}</th>
                  {onOpen && (
                    <th scope="col">
                      <span className={styles.hidden}>{t.edit}</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {[...tests].reverse().map((test) => (
                  <tr key={test.id}>
                    <td>
                      <strong>{test.name}</strong>
                      <small className={styles.sub}>{dayDate(test.day)}</small>
                    </td>
                    {test.scores.map((value, index) => (
                      <td key={index}>{score(value)}</td>
                    ))}
                    <td>
                      <strong>{score(averageOf(test.scores, scale))}</strong>
                    </td>
                    {onOpen && (
                      <td>
                        <button
                          type="button"
                          className={small}
                          aria-label={t.editOf(test.name)}
                          onClick={() => onOpen({ kind: "test", test })}
                        >
                          {t.edit}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <RoomEmpty title={t.empty}>
            {onOpen ? t.emptyHelp : t.emptyView}
          </RoomEmpty>
        )}
      </RoomPanel>
    </>
  );
}

/* ------------------------------ remarks ------------------------------ */

export function RemarksPanel({
  room,
  onOpen,
  learner = false,
}: {
  room: Room;
  onOpen?: Open;
  learner?: boolean;
}) {
  const { teaching, learning } = useT();
  const t = teaching.remarks;
  return (
    <RoomPanel
      title={learner ? learning.remarks : t.title}
      about={!learner && t.about}
      action={
        onOpen && (
          <button
            type="button"
            className={small}
            onClick={() => onOpen({ kind: "remark" })}
          >
            {t.add}
          </button>
        )
      }
    >
      {room.remarks.length ? (
        <ul className={styles.remarks}>
          {room.remarks.map((remark) => (
            <li key={remark.id}>
              <div className={styles.remarkHead}>
                {formatDate(remark.at)}
                {remark.private && (
                  <span className={classStyles.tag}>{t.private}</span>
                )}
              </div>
              <RemarkText remark={remark} />
            </li>
          ))}
        </ul>
      ) : (
        <RoomEmpty title={t.empty}>{t.emptyHelp}</RoomEmpty>
      )}
    </RoomPanel>
  );
}

export function RemarkText({ remark }: { remark: RoomRemark }) {
  const t = useT().teaching.remarks;
  return (
    <dl className={styles.facts}>
      {remark.good && (
        <div>
          <dt>{t.good}</dt>
          <dd>{remark.good}</dd>
        </div>
      )}
      <div>
        <dt>{remark.private ? t.note : t.improve}</dt>
        <dd>{remark.improve}</dd>
      </div>
    </dl>
  );
}
