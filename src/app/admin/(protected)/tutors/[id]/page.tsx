import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getAccess } from "@/features/accounts/server/access";
import { requireAdminPage } from "@/features/admin-auth/server/guard";
import { AccountAccessPanel } from "@/features/admin/components/account-access";
import {
  AvailabilitySelect,
  CopyCode,
  StatusActions,
} from "@/features/admin/components/detail-controls";
import {
  Activity,
  Muted,
  Panel,
  Properties,
  Section,
  detailStyles as detail,
  type ActivityItem,
} from "@/features/admin/components/detail-view";
import {
  Ago,
  ListEmpty,
  renderTime,
} from "@/features/admin/components/list-view";
import { NoteForm } from "@/features/admin/components/note-form";
import {
  CardIcon,
  Facts,
  MailItem,
  PhoneItem,
  RecordCard,
} from "@/features/admin/components/record-card";
import { RecordTabs } from "@/features/admin/components/record-tabs";
import { TutorEditRequests } from "@/features/admin/components/tutor-edit-requests";
import styles from "@/features/admin/components/tutor-profile.module.css";
import {
  TutorReviewForm,
  type ReviewView,
} from "@/features/admin/components/tutor-review-form";
import { ErrorNotice, StatusBadge } from "@/features/admin/components/ui";
import {
  moneyText,
  optionLabels,
  statusLabelSet,
} from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { labelOf } from "@/features/admin/labels";
import { connectionsForTutor, getTutor } from "@/features/admin/server/queries";
import { missingReviews, reviewChecks } from "@/features/admin/server/service";
import {
  DECLINED_ENTRY,
  PROFILE_ENTRY,
  SCHEDULE_ENTRY,
} from "@/features/tutor-applications/server/availability";
import {
  formatDate,
  formatDateTime,
  todayInVietnam,
} from "@/shared/lib/format";
import {
  normalizeStatus,
  statusLabel,
  statusOptions,
  tutorStatuses,
} from "@/shared/lib/workflow";

export const dynamic = "force-dynamic";

/** Orange waits for the team, green can be introduced. */
const PILLS: Record<string, "good" | "warn" | undefined> = {
  NEW: "warn",
  REVIEWING: "warn",
  ELIGIBLE: "good",
};

const named = (labels: Record<string, string>, values?: string[]) =>
  (values ?? []).map((value) => labelOf(labels, value));

const isStatus = (value?: string) =>
  (tutorStatuses as readonly string[]).includes(value ?? "");

export default async function TutorApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminPage();
  const { id } = await params;
  const locale = await getAdminLocale();
  const { tutors: t, records, shell } = adminMessages[locale];
  const labels = optionLabels(locale);
  const statuses = statusLabelSet(locale);
  let item: Awaited<ReturnType<typeof getTutor>>;
  let connections: Awaited<ReturnType<typeof connectionsForTutor>>;
  let access: Awaited<ReturnType<typeof getAccess>>;
  try {
    [item, connections, access] = await Promise.all([
      getTutor(actor, id),
      connectionsForTutor(actor, id),
      getAccess(actor, "tutor", id),
    ]);
  } catch {
    return <ErrorNotice>{t.loadError}</ErrorNotice>;
  }
  if (!item) notFound();

  const now = renderTime();
  const status = normalizeStatus("tutor", item.status);
  const missing = missingReviews(item.reviews);
  const views: ReviewView[] = reviewChecks.map((check) => {
    const step = item.reviews?.[check];
    return {
      check,
      title: t.review.steps[check],
      hint: t.review.hints[check],
      reviewed: Boolean(step?.reviewed),
      summary: step?.reviewed
        ? t.review.summary(formatDate(step.reviewedAt), step.reviewedBy || "—")
        : "",
      note: step?.note ?? "",
    };
  });
  const options = statusOptions("tutor", status, statuses).filter(
    (option) => option.value !== "ELIGIBLE" || missing.length === 0,
  );
  const primary =
    status === "NEW"
      ? "REVIEWING"
      : status === "REVIEWING" && !missing.length
        ? "ELIGIBLE"
        : undefined;
  const accepting =
    typeof item.acceptingStudents === "boolean" ? item.acceptingStudents : null;

  // Stored as English text by setAvailability().
  const availabilityText = (value = "") =>
    (
      ({
        "Taking learners": t.accepting.yes,
        Paused: t.accepting.no,
        "Availability not confirmed": t.accepting.unknown,
      }) as Record<string, string>
    )[value] ?? value;

  const ownChanges: Record<string, string> = {
    [SCHEDULE_ENTRY]: t.detail.activity.schedule,
    [PROFILE_ENTRY]: t.detail.activity.profile,
    [DECLINED_ENTRY]: t.detail.activity.declined,
  };
  const activity: ActivityItem[] = [
    { kind: "created", at: item.createdAt, text: t.detail.activity.submitted },
    // Tutor history also holds availability changes written as plain text.
    ...(item.statusHistory ?? []).map((entry): ActivityItem =>
      isStatus(entry.to)
        ? {
            kind: "status",
            at: entry.at,
            by: entry.by,
            note: entry.note,
            text: entry.from
              ? records.activity.moved(
                  statusLabel("tutor", entry.from, statuses),
                  statusLabel("tutor", entry.to, statuses),
                )
              : records.activity.set(statusLabel("tutor", entry.to, statuses)),
          }
        : {
            kind: "availability",
            at: entry.at,
            by: entry.by,
            text:
              ownChanges[entry.to ?? ""] ??
              t.detail.activity.availability(
                availabilityText(entry.from),
                availabilityText(entry.to),
              ),
          },
    ),
    ...reviewChecks.flatMap((check): ActivityItem[] => {
      const step = item.reviews?.[check];
      return step?.reviewed && step.reviewedAt
        ? [
            {
              kind: "review",
              at: step.reviewedAt,
              by: step.reviewedBy,
              text: t.detail.activity.reviewed(t.review.steps[check]),
            },
          ]
        : [];
    }),
    ...(item.internalNoteUpdatedAt
      ? [
          {
            kind: "note" as const,
            at: item.internalNoteUpdatedAt,
            by: item.internalNoteUpdatedBy,
            text: records.activity.note,
          },
        ]
      : []),
  ];

  const teaching = t.detail.teaching;
  const certificates = item.certificateList?.length
    ? item.certificateList.map((cert) =>
        [
          cert.type === "other"
            ? cert.name
            : labelOf(labels.certificate, cert.type),
          cert.score,
          cert.year ? `(${cert.year})` : "",
        ]
          .filter(Boolean)
          .join(" "),
      )
    : [item.certificates ?? ""].filter(Boolean);
  const requests = item.editRequests ?? [];
  const showAccess = status === "ELIGIBLE" || access.state !== "none";

  const profileTab = (
    <>
      <Section title={t.detail.intro.title}>
        <p className={styles.intro}>
          {item.experienceNote || t.detail.intro.missing}
        </p>
      </Section>
      <Section title={teaching.title}>
        <Facts
          items={[
            {
              label: teaching.areas,
              value: (
                <Chips
                  values={named(labels.teachingArea, item.teachingAreas)}
                />
              ),
            },
            {
              label: teaching.levels,
              value: (
                <Chips values={named(labels.tutorLevel, item.learnerLevels)} />
              ),
            },
            ...(item.otherTeachingArea
              ? [{ label: teaching.other, value: item.otherTeachingArea }]
              : []),
            {
              label: teaching.format,
              value: labelOf(labels.format, item.format),
            },
            {
              label: teaching.fee,
              value: moneyText(item.expectedFee, locale) ?? t.negotiable,
            },
            {
              label: teaching.experience,
              value: labelOf(labels.experience, item.experience),
            },
            {
              label: teaching.slots,
              value: named(labels.slot, item.availabilitySlots).join(", "),
            },
            ...(item.area ? [{ label: teaching.place, value: item.area }] : []),
          ]}
        />
      </Section>
      <Section
        title={teaching.learning}
        action={
          item.reviews?.certificates?.reviewed && (
            <span className={`${detail.pill} ${detail.pillGood}`}>
              {teaching.verified}
            </span>
          )
        }
      >
        <Facts
          items={[
            {
              label: teaching.education,
              value: item.education
                ? labelOf(labels.education, item.education)
                : "",
            },
            { label: teaching.major, value: item.major },
            { label: teaching.school, value: item.school },
            {
              label: teaching.certificates,
              value: certificates.join("; "),
            },
          ]}
        />
      </Section>
      <Section title={records.contact.title}>
        <Facts
          items={[
            {
              label: records.contact.channel,
              value: labelOf(labels.channel, item.preferredChannel),
            },
            {
              label: records.contact.consent,
              value: formatDateTime(item.consentAt),
            },
            {
              label: t.detail.code,
              value: (
                <span className={detail.inlineValue}>
                  {item.referenceCode}
                  <CopyCode value={item.referenceCode} />
                </span>
              ),
            },
          ]}
        />
        <p className={detail.note}>{t.detail.privacy}</p>
      </Section>
    </>
  );

  const reviewTab = (
    <>
      <Section title={t.review.title}>
        <TutorReviewForm
          endpoint={`/api/admin/tutors/${id}/review`}
          tutor={item.fullName}
          views={views}
          today={todayInVietnam()}
          editable={status === "REVIEWING"}
          lockedReason={status === "NEW" ? t.review.lockedNew : t.review.locked}
        />
      </Section>
      <TutorEditRequests
        id={id}
        requests={requests.map((request) => ({
          id: String(request._id),
          field: request.field,
          text: request.text,
          at: new Date(request.at).toISOString(),
        }))}
        profile={{
          areas: item.teachingAreas,
          other: item.otherTeachingArea ?? "",
          levels: item.learnerLevels,
          experience: item.experience,
          education: item.education ?? "",
          school: item.school ?? "",
          major: item.major ?? "",
        }}
      />
    </>
  );

  const activityTab = (
    <>
      <Section title={t.detail.connections.title}>
        {connections.length ? (
          <ul className={styles.rows}>
            {connections.map((connection) => (
              <li key={String(connection._id)}>
                <div className={styles.rowCopy}>
                  <h3>
                    <Link href={`/admin/connections/${String(connection._id)}`}>
                      {connection.otherName}
                    </Link>
                  </h3>
                  <p>
                    {t.detail.connections.updated}{" "}
                    <Ago
                      value={connection.statusUpdatedAt}
                      now={now}
                      locale={locale}
                    />
                  </p>
                </div>
                <StatusBadge
                  kind="connection"
                  locale={locale}
                  status={connection.status}
                />
              </li>
            ))}
          </ul>
        ) : (
          <ListEmpty title={t.detail.connections.emptyTitle}>
            {t.detail.connections.emptyBody}
          </ListEmpty>
        )}
      </Section>
      <Activity items={activity} now={now} locale={locale} />
    </>
  );

  return (
    <>
      <RecordCard
        back={{ href: "/admin/tutors", label: shell.pages.tutors.title }}
        icon={
          item.hasPhoto ? (
            // Served by an admin-only route with the session cookie,
            // so it is not passed through the image optimiser.
            <Image
              unoptimized
              className={styles.photo}
              src={`/api/admin/tutors/${id}/photo`}
              alt={t.detail.intro.photo(item.fullName)}
              width={84}
              height={84}
            />
          ) : (
            <CardIcon tone="tutor" />
          )
        }
        title={item.fullName}
        pill={{
          label: statusLabel("tutor", status, statuses),
          tone: PILLS[status],
        }}
        headline={item.headline}
        reach={
          <>
            <PhoneItem
              phone={item.phone}
              note={item.phoneHasZalo ? "Zalo" : undefined}
              copyLabel={records.contact.copyPhone}
            />
            <MailItem
              email={item.email}
              copyLabel={records.contact.copyEmail}
            />
          </>
        }
        actions={
          <>
            <StatusActions
              kind="tutor"
              endpoint={`/api/admin/tutors/${id}/status`}
              current={status}
              options={options}
              primary={primary}
              help={{
                ELIGIBLE: t.detail.help.approve,
                INELIGIBLE: t.detail.help.reject,
              }}
              reopenLabel={status === "NEW" ? undefined : t.detail.reopen}
            />
          </>
        }
      />

      <RecordTabs
        label={t.detail.tabsLabel}
        tabs={[
          {
            key: "profile",
            label: t.detail.tabs.profile,
            content: profileTab,
          },
          {
            key: "review",
            label: t.detail.tabs.review,
            state: `${reviewChecks.length - missing.length}/${reviewChecks.length}`,
            waiting: requests.length
              ? t.detail.waiting(requests.length)
              : undefined,
            content: reviewTab,
          },
          {
            key: "activity",
            label: t.detail.tabs.activity,
            content: activityTab,
          },
        ]}
        aside={
          <aside className={styles.aside} aria-label={t.detail.handling}>
            <Properties
              title={t.detail.handling}
              items={[
                {
                  label: t.detail.accepting,
                  value: <AvailabilitySelect id={id} current={accepting} />,
                },
                {
                  label: t.detail.verification,
                  value: t.reviewed(reviewChecks.length - missing.length),
                },
                // Its own panel says more once there is something to do.
                ...(showAccess
                  ? []
                  : [
                      {
                        label: t.detail.account,
                        value: records.access.states.none,
                      },
                    ]),
              ]}
            />
            {showAccess && (
              <Panel title={records.access.tutor}>
                <AccountAccessPanel
                  endpoint={`/api/admin/tutors/${id}/account`}
                  access={access}
                  defaultEmail={item.email ?? ""}
                  canIssue={status === "ELIGIBLE"}
                />
              </Panel>
            )}
            <Panel title={records.note.title}>
              <NoteForm
                key={`${item.internalNoteUpdatedAt ?? "none"}`}
                endpoint={`/api/admin/tutors/${id}/note`}
                initial={item.internalNote ?? ""}
                hideLabel
                meta={
                  item.internalNoteUpdatedAt
                    ? records.note.updated(
                        formatDateTime(item.internalNoteUpdatedAt),
                        item.internalNoteUpdatedBy ?? "",
                      )
                    : undefined
                }
              />
            </Panel>
          </aside>
        }
      />
    </>
  );
}

function Chips({ values }: { values: string[] }) {
  if (!values.length) return <Muted>—</Muted>;
  return (
    <ul className={styles.chips}>
      {values.map((value) => (
        <li key={value}>{value}</li>
      ))}
    </ul>
  );
}
