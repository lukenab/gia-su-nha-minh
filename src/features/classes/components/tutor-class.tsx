"use client";

import { Phone } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useRef, type KeyboardEvent } from "react";

import tutorStyles from "@/features/accounts/components/tutor.module.css";
import { RecordCrumbs } from "@/features/admin/components/breadcrumb";
import { MailIcon } from "@/features/admin/components/icons";
import { PageHeader } from "@/features/admin/components/ui";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { optionLabels } from "@/features/admin/i18n/format";
import { formatDate } from "@/shared/lib/format";
import { labelOf } from "@/shared/lib/options";

import type { OwnClass } from "../server/teaching";

import { heldLessons, plannedCount } from "../progress";
import { tasksOf } from "../room";
import { scheduleText } from "../text";
import { isWebLink } from "../validation";
import classStyles from "./classes.module.css";
import { useRoomForms } from "./room-forms";
import {
  AttendancePanel,
  LessonsPanel,
  RemarksPanel,
  RoomPanel,
  ScoresPanel,
  SyllabusPanel,
} from "./room-parts";
import { EnterRoom, usePlace } from "./room-place";
import styles from "./room.module.css";

const TABS = ["lessons", "syllabus", "scores", "remarks", "learner"] as const;
type Tab = (typeof TABS)[number];

/** Where a tutor runs one class; an ended class can only be read. */
export function TutorClass({ room, learner }: OwnClass) {
  const { classes, teaching } = useT();
  const labels = optionLabels(useAdminLocale());
  const t = teaching.room;
  const place = usePlace(room);
  const { open, send, busy, forms } = useRoomForms();
  // In the address, so going back or reloading keeps the open part.
  const asked = useSearchParams().get("tab");
  const tab = TABS.find((name) => name === asked) ?? "lessons";
  const list = useRef<HTMLDivElement>(null);
  const tasks = tasksOf(room).length;
  const onOpen = room.open
    ? (form: Parameters<typeof open>[1]) => open(room, form)
    : undefined;

  function choose(next: Tab) {
    window.history.replaceState(
      null,
      "",
      next === "lessons" ? window.location.pathname : `?tab=${next}`,
    );
  }
  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const shown = [
      ...(list.current?.querySelectorAll<HTMLElement>("[role=tab]") ?? []),
    ].filter((button) => button.offsetParent);
    const now = shown.findIndex((button) => button.dataset.tab === tab);
    const next = shown[(now + step + shown.length) % shown.length];
    next?.focus();
    next?.click();
  }
  const details = (
    <Details
      room={room}
      learner={learner}
      onEdit={onOpen && (() => onOpen({ kind: "place" }))}
    />
  );

  return (
    <>
      <RecordCrumbs
        parent={{ label: teaching.nav.classes, href: "/account/classes" }}
        label={room.learner}
      />
      <PageHeader
        title={room.learner}
        description={
          <span className={tutorStyles.meta}>
            <span>{labelOf(labels.goal, room.goal)}</span>
            <span>{scheduleText(room.slots, room.minutes, classes)}</span>
            <span>{place}</span>
          </span>
        }
        actions={
          room.open ? (
            <EnterRoom room={room} />
          ) : (
            <span className={classStyles.tag}>{t.ended}</span>
          )
        }
      />
      <div
        ref={list}
        className={tutorStyles.tabs}
        role="tablist"
        aria-label={t.tabsLabel}
        onKeyDown={onKeyDown}
      >
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`tab-${name}`}
            data-tab={name}
            className={name === "learner" ? tutorStyles.learnerTab : undefined}
            aria-selected={tab === name}
            aria-controls="class-part"
            tabIndex={tab === name ? 0 : -1}
            onClick={() => choose(name)}
          >
            {t.tabs[name]}
            {name === "lessons" && tasks > 0 && (
              <span className={tutorStyles.count}>
                <span aria-hidden="true">{tasks}</span>
                <span className={styles.hidden}>
                  {teaching.nav.tasks(tasks)}
                </span>
              </span>
            )}
          </button>
        ))}
      </div>
      <div className={tutorStyles.classColumns}>
        <div
          id="class-part"
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
          tabIndex={-1}
        >
          {tab === "lessons" && (
            <>
              <AttendancePanel room={room} />
              <LessonsPanel room={room} onOpen={onOpen} />
            </>
          )}
          {tab === "syllabus" && (
            <SyllabusPanel
              room={room}
              onOpen={onOpen}
              onShift={(unit, by) =>
                void send(
                  room,
                  { action: "shiftUnit", unit, by },
                  teaching.syllabus.saved,
                )
              }
              busy={busy}
            />
          )}
          {tab === "scores" && <ScoresPanel room={room} onOpen={onOpen} />}
          {tab === "remarks" && <RemarksPanel room={room} onOpen={onOpen} />}
          {tab === "learner" && details}
        </div>
        {tab !== "learner" && (
          <aside className={tutorStyles.aside} aria-label={t.info}>
            {details}
          </aside>
        )}
      </div>
      {forms}
    </>
  );
}

function Details({
  room,
  learner,
  onEdit,
}: OwnClass & { onEdit?: () => void }) {
  const { classes, teaching } = useT();
  const labels = optionLabels(useAdminLocale());
  const t = teaching.room;
  const { contact } = learner;
  const online = room.format === "online";
  const facts = (items: [string, React.ReactNode][]) => (
    <dl className={styles.facts}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <>
      <RoomPanel title={t.learner}>
        <ul className={tutorStyles.reach}>
          <li>
            <Phone size={19} strokeWidth={1.6} aria-hidden="true" />
            <span>
              <small>{t.phone}</small>
              {contact?.phone ? (
                <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>
                  {contact.phone}
                </a>
              ) : (
                t.noContact
              )}
            </span>
          </li>
          <li>
            <MailIcon />
            <span>
              <small>{t.email}</small>
              {contact?.email ? (
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              ) : (
                t.noContact
              )}
            </span>
          </li>
        </ul>
        {facts([
          [t.level, labelOf(labels.level, learner.level)],
          [t.target, room.target || t.noPlace],
          ...(learner.concerns.length
            ? [
                [
                  t.concerns,
                  learner.concerns
                    .map((concern) => labelOf(labels.concern, concern))
                    .join(", "),
                ] as [string, string],
              ]
            : []),
        ])}
      </RoomPanel>
      <RoomPanel
        title={t.info}
        action={
          onEdit && (
            <button
              type="button"
              className={`${styles.button} ${styles.small}`}
              aria-label={
                online ? teaching.place.title : teaching.place.titleAddress
              }
              onClick={onEdit}
            >
              {t.edit}
            </button>
          )
        }
      >
        {facts([
          [t.schedule, scheduleText(room.slots, room.minutes, classes)],
          [
            online ? t.link : t.address,
            !room.place ? (
              t.noPlace
            ) : online && isWebLink(room.place) ? (
              <a
                key="link"
                className={styles.link}
                href={room.place}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t.openLink}
                <span className={styles.hidden}>
                  {" "}
                  {teaching.account.newTab}
                </span>
              </a>
            ) : (
              room.place
            ),
          ],
          [t.start, formatDate(room.lessons[0]?.at)],
          [
            t.progress,
            classes.progress(
              heldLessons(room.lessons).length,
              plannedCount(room.lessons),
            ),
          ],
        ])}
      </RoomPanel>
    </>
  );
}
