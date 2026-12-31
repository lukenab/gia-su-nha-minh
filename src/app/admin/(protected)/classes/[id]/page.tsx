import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAdminPage } from "@/features/admin-auth/server/guard";
import {
  DetailHeader,
  DetailLayout,
  Panel,
  Properties,
} from "@/features/admin/components/detail-view";
import { ErrorNotice } from "@/features/admin/components/ui";
import { optionLabels } from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import styles from "@/features/classes/components/classes.module.css";
import { EndClass } from "@/features/classes/components/end-class";
import {
  OpenClassButton,
  OpenClassProvider,
} from "@/features/classes/components/open-class";
import {
  LessonsPanel,
  RemarksPanel,
  ScoresPanel,
  SyllabusPanel,
} from "@/features/classes/components/room-parts";
import { WarningTags } from "@/features/classes/components/tags";
import {
  attendanceRate,
  classWarnings,
  heldLessons,
  plannedCount,
} from "@/features/classes/progress";
import { isPast } from "@/features/classes/room";
import { getClass, listWaitingPairs } from "@/features/classes/server/service";
import { isWebLink } from "@/features/classes/validation";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { labelOf } from "@/shared/lib/options";

export const dynamic = "force-dynamic";

type StudyClass = NonNullable<Awaited<ReturnType<typeof getClass>>>;

export default async function ClassPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminPage();
  const { id } = await params;
  const locale = await getAdminLocale();
  const { classes: t, shell } = adminMessages[locale];
  const d = t.detail;
  let item: StudyClass | null;
  let again: Awaited<ReturnType<typeof listWaitingPairs>>;
  try {
    item = await getClass(actor, id);
    // The two may continue after a class has ended.
    again =
      item && !item.open ? await listWaitingPairs(actor, item.connection) : [];
  } catch {
    return <ErrorNotice>{t.loadError}</ErrorNotice>;
  }
  if (!item) notFound();

  const labels = optionLabels(locale);
  const { room, minutes, learner, tutor, readAt: now } = item;
  const { lessons } = room;
  const left = lessons.filter((lesson) => !isPast(lesson, room)).length;
  const rate = attendanceRate(lessons);
  const online = item.format === "online";

  const contact = (of: StudyClass["learner"]) => [
    {
      label: d.phone,
      value: of.phone ? (
        <a href={`tel:${of.phone.replace(/[^\d+]/g, "")}`}>{of.phone}</a>
      ) : (
        "—"
      ),
    },
    {
      label: d.email,
      value: of.email ? (
        <a className={styles.place} href={`mailto:${of.email}`}>
          {of.email}
        </a>
      ) : (
        "—"
      ),
    },
  ];

  return (
    <OpenClassProvider pairs={again}>
      <DetailHeader
        back={{ href: "/admin/classes", label: shell.pages.classes.title }}
        title={learner.name}
        meta={
          <>
            {labelOf(labels.goal, item.goal)}
            <span aria-hidden="true">·</span>
            {tutor.name}
            <WarningTags
              item={{
                open: item.open,
                warnings: item.open ? classWarnings(lessons, minutes, now) : [],
              }}
              t={t}
            />
          </>
        }
        actions={
          <>
            {again.length > 0 && (
              <OpenClassButton
                connection={item.connection}
                label={t.open.again}
              />
            )}
            <EndClass
              id={id}
              revision={item.revision}
              open={item.open}
              learner={learner.name}
              tutor={tutor.name}
              left={left}
            />
          </>
        }
      />
      <DetailLayout
        locale={locale}
        main={
          <>
            <LessonsPanel room={room} />
            <SyllabusPanel room={room} />
            <ScoresPanel room={room} />
            <RemarksPanel room={room} />
          </>
        }
        aside={
          <>
            <Properties
              locale={locale}
              title={d.info}
              items={[
                { label: d.target, value: item.target },
                { label: d.format, value: t.format[item.format as "online"] },
                {
                  label: online ? d.link : d.address,
                  value: !item.place ? (
                    d.noPlace
                  ) : online && isWebLink(item.place) ? (
                    <a
                      href={item.place}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {d.openLink} ↗
                    </a>
                  ) : (
                    <span className={styles.place}>{item.place}</span>
                  ),
                },
                { label: d.start, value: formatDate(lessons[0]?.at) },
                {
                  label: d.progress,
                  value: t.progress(
                    heldLessons(lessons).length,
                    plannedCount(lessons),
                  ),
                },
                {
                  label: d.attendance,
                  value: rate === null ? t.noAttendance : `${rate}%`,
                },
                {
                  label: d.connection,
                  value: (
                    <Link href={`/admin/connections/${item.connection}`}>
                      {d.openConnection} →
                    </Link>
                  ),
                },
              ]}
            />
            <Properties
              locale={locale}
              title={d.learner}
              items={[
                { label: d.level, value: labelOf(labels.level, item.level) },
                ...contact(learner),
                {
                  label: d.request,
                  value: (
                    <Link href={`/admin/requests/${item.request}`}>
                      {d.openRequest} →
                    </Link>
                  ),
                },
              ]}
            />
            <Properties
              locale={locale}
              title={d.tutor}
              items={[
                ...contact(tutor),
                {
                  label: d.profile,
                  value: (
                    <Link href={`/admin/tutors/${item.tutorId}`}>
                      {d.openProfile} →
                    </Link>
                  ),
                },
              ]}
            />
            <Panel title={d.history}>
              <ul className={styles.history}>
                {[...item.history].reverse().map((entry) => (
                  <li key={String(entry.at)}>
                    {(entry.action === "opened" ? d.openedBy : d.endedBy)(
                      entry.by,
                      formatDateTime(entry.at),
                    )}
                    {entry.note && <p>{entry.note}</p>}
                  </li>
                ))}
              </ul>
            </Panel>
          </>
        }
      />
    </OpenClassProvider>
  );
}
