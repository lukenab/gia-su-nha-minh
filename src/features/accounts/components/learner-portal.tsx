"use client";

import { Check, Lock, Phone } from "lucide-react";

import type { Room } from "@/features/classes/room";

import { MailIcon } from "@/features/admin/components/icons";
import { PageHeader } from "@/features/admin/components/ui";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";
import { moneyText, optionLabels } from "@/features/admin/i18n/format";
import classStyles from "@/features/classes/components/classes.module.css";
import { HoursCard } from "@/features/classes/components/hours-card";
import { RoomEmpty, RoomPanel } from "@/features/classes/components/room-parts";
import { EnterRoom, usePlace } from "@/features/classes/components/room-place";
import styles from "@/features/classes/components/room.module.css";
import { plannedCount } from "@/features/classes/progress";
import { scheduleText } from "@/features/classes/text";
import { site } from "@/shared/config/site";
import { formatDate } from "@/shared/lib/format";
import { labelOf } from "@/shared/lib/options";

import type { Course } from "../server/portal";

import { slotsText } from "./portal-text";
import { Areas, Certificates, Chips, Facts } from "./profile-parts";
import { Photo } from "./tutor-photo";
import tutorStyles from "./tutor.module.css";

type Hours = { hours: string[]; slots: string[] };

/**
 * The tutor and the class. Until the class opens it is the only page, and
 * says what is still missing.
 */
export function LearnerClass({
  course,
  ...hours
}: Hours & { course: Course | undefined }) {
  const { learning, account } = useT();
  const labels = optionLabels(useAdminLocale());
  if (!course)
    return (
      <>
        <PageHeader title={learning.waiting.title} />
        <div className={tutorStyles.columns}>
          <RoomPanel title={learning.class.info}>
            <RoomEmpty title={account.learner.empty}>
              {account.learner.emptyHelp}
            </RoomEmpty>
          </RoomPanel>
          <div>
            <Free {...hours} />
            <Help />
          </div>
        </div>
      </>
    );
  const { room, tutor } = course;
  if (!room) return <Waiting course={course} {...hours} />;
  return (
    <>
      <PageHeader
        title={learning.nav.class}
        description={learning.with(
          labelOf(labels.goal, course.goal),
          tutor?.name ?? "",
        )}
      />
      <div className={tutorStyles.columns}>
        <div>
          <Tutor course={course} />
          {tutor && (
            <RoomPanel title={learning.class.certificates}>
              {tutor.certificatesVerified ? (
                <Certificates portal={tutor} />
              ) : (
                <RoomEmpty title={learning.class.noCertificates} />
              )}
            </RoomPanel>
          )}
        </div>
        <div>
          <ClassInfo room={room} />
          <Fee course={course} />
          <Free {...hours} />
          <Help />
        </div>
      </div>
    </>
  );
}

function Waiting({ course, ...hours }: Hours & { course: Course }) {
  const locale = useAdminLocale();
  const t = useT().learning.waiting;
  const { steps, paid, paidAt, fee } = course;
  const day = (value: string | null) => (value ? formatDate(value) : "");
  const now = paid ? 5 : 4;
  return (
    <>
      <PageHeader title={t.title} description={paid ? t.paid : t.unpaid} />
      <div className={tutorStyles.columns}>
        <div>
          <RoomPanel title={t.progress}>
            <ol className={tutorStyles.steps}>
              {[
                [t.sent, day(steps.sent)],
                [t.discussed, day(steps.discussed)],
                [t.introduced, day(steps.introduced)],
                [t.agreed, day(steps.agreed)],
                [
                  t.pay,
                  paid ? day(paidAt) : t.payHelp(moneyText(fee, locale) ?? ""),
                ],
                [t.open, paid ? t.openPaidHelp : t.openHelp],
              ].map(([title, text], index) => (
                <li
                  key={title}
                  data-done={index < now || undefined}
                  aria-current={index === now ? "step" : undefined}
                >
                  <i aria-hidden="true">
                    {index < now ? (
                      <Check size={16} strokeWidth={2.4} />
                    ) : (
                      index + 1
                    )}
                  </i>
                  <div>
                    <strong>{title}</strong>
                    {text && <small>{text}</small>}
                  </div>
                </li>
              ))}
            </ol>
          </RoomPanel>
          <Free {...hours} />
        </div>
        <div>
          <Tutor course={course} brief />
          <Help />
        </div>
      </div>
    </>
  );
}

/* ------------------------------- parts ------------------------------- */

function Tutor({
  course: { tutor, paid },
  brief = false,
}: {
  course: Course;
  /** Before the class opens, only what helps to recognise the tutor. */
  brief?: boolean;
}) {
  const locale = useAdminLocale();
  const { teaching, learning } = useT();
  const labels = optionLabels(locale);
  const t = learning.class;
  const words = teaching.profile;
  if (!tutor)
    return (
      <RoomPanel title={t.tutor}>
        <RoomEmpty title={t.noTutor} />
      </RoomPanel>
    );
  const { contact } = tutor;
  const money = moneyText(tutor.teaching.fee, locale);
  const items: [string, React.ReactNode][] = [
    [words.areas, <Areas key="areas" portal={tutor} />],
  ];
  if (!brief)
    items.push([
      words.levels,
      <Chips
        key="levels"
        items={tutor.levels.map((level) => labelOf(labels.tutorLevel, level))}
      />,
    ]);
  items.push([
    words.experience,
    labelOf(labels.experience, tutor.teaching.experience),
  ]);
  if (!brief)
    items.push([words.format, labelOf(labels.format, tutor.teaching.format)]);
  items.push([t.rate, money ? words.perLesson(money) : words.unknown]);
  if (!brief && tutor.bio) items.push([words.bio, tutor.bio]);
  return (
    <RoomPanel title={t.tutor}>
      <div className={tutorStyles.who}>
        <Photo
          portal={tutor}
          photoVersion={0}
          src={
            tutor.hasPhoto ? `/api/account/tutors/${tutor.id}/photo` : undefined
          }
        />
        <div>
          <h3>{tutor.name}</h3>
          {tutor.headline && <p>{tutor.headline}</p>}
        </div>
      </div>
      {contact ? (
        <ul className={tutorStyles.reach}>
          {contact.phone && (
            <li>
              <Phone size={19} strokeWidth={1.6} aria-hidden="true" />
              <span>
                <small>{teaching.room.phone}</small>
                <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>
                  {contact.phone}
                </a>
              </span>
            </li>
          )}
          {contact.email && (
            <li>
              <MailIcon />
              <span>
                <small>{teaching.room.email}</small>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </span>
            </li>
          )}
        </ul>
      ) : (
        // An ended connection hides them too, and no payment brings them back.
        !paid && (
          <p className={tutorStyles.locked}>
            <Lock size={17} strokeWidth={1.8} aria-hidden="true" />
            {t.contactLocked}
          </p>
        )
      )}
      <Facts
        items={[
          ...(contact?.channel
            ? [
                [t.channel, labelOf(labels.channel, contact.channel)] as [
                  string,
                  string,
                ],
              ]
            : []),
          ...items,
        ]}
      />
    </RoomPanel>
  );
}

function ClassInfo({ room }: { room: Room }) {
  const { classes, teaching, learning } = useT();
  const place = usePlace(room);
  const t = teaching.room;
  return (
    <RoomPanel
      title={learning.class.info}
      action={
        room.open ? (
          <EnterRoom room={room} small />
        ) : (
          <span className={classStyles.tag}>{t.ended}</span>
        )
      }
    >
      <Facts
        items={[
          [t.schedule, scheduleText(room.slots, room.minutes, classes)],
          [teaching.profile.format, place],
          [t.start, formatDate(room.lessons[0]?.at)],
          [
            learning.class.count,
            learning.class.lessons(plannedCount(room.lessons)),
          ],
        ]}
      />
    </RoomPanel>
  );
}

function Fee({ course: { fee, paid, paidAt } }: { course: Course }) {
  const locale = useAdminLocale();
  const t = useT().learning.class;
  if (fee === null) return null;
  return (
    <RoomPanel title={t.fee} about={t.feeHelp}>
      <ul className={styles.rows}>
        <li>
          <span className={styles.copy}>
            <strong>{moneyText(fee, locale)}</strong>
            {paidAt && <small>{t.paidOn(formatDate(paidAt))}</small>}
          </span>
          <span
            className={`${classStyles.tag} ${paid ? classStyles.good : classStyles.attention}`}
          >
            {paid ? t.paid : t.due}
          </span>
        </li>
      </ul>
    </RoomPanel>
  );
}

function Free({ hours, slots }: Hours) {
  const labels = optionLabels(useAdminLocale());
  return (
    <HoursCard
      role="learner"
      className={`${styles.panel} ${tutorStyles.hours}`}
      buttonClass={`${styles.button} ${styles.small}`}
      saved={hours}
      registered={slotsText(slots, labels)}
    />
  );
}

function Help() {
  const t = useT().account.help;
  return (
    <RoomPanel title={t.title} about={t.text}>
      <a
        className={`${styles.button} ${tutorStyles.support}`}
        href={site.facebookUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t.action}
        <span className={styles.hidden}> ({t.newTab})</span>
      </a>
    </RoomPanel>
  );
}
