import Image from "next/image";
import { notFound } from "next/navigation";

import { getAccess } from "@/features/accounts/server/access";
import { requireAdminPage } from "@/features/admin-auth/server/guard";
import { AccountAccessPanel } from "@/features/admin/components/account-access";
import {
  AvailabilitySelect,
  CopyButton,
  StatusActions,
} from "@/features/admin/components/detail-controls";
import {
  Activity,
  DetailHeader,
  DetailLayout,
  Fields,
  MoreDetails,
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
  PrimaryCell,
  listStyles as list,
  renderTime,
} from "@/features/admin/components/list-view";
import { NoteForm } from "@/features/admin/components/note-form";
import { TutorEditRequests } from "@/features/admin/components/tutor-edit-requests";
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

const joined = (labels: Record<string, string>, values?: string[]) =>
  (values ?? []).map((value) => labelOf(labels, value)).join(", ");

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

  return (
    <>
      <DetailHeader
        back={{ href: "/admin/tutors", label: shell.pages.tutors.title }}
        title={item.fullName}
        code={item.referenceCode}
        meta={
          <>
            {t.detail.submitted}{" "}
            <Ago value={item.createdAt} now={now} locale={locale} />
          </>
        }
        actions={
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
        }
      />

      <DetailLayout
        locale={locale}
        main={
          <>
            <TutorEditRequests
              id={id}
              requests={(item.editRequests ?? []).map((request) => ({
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
            <Section title={t.review.title} description={t.review.description}>
              <TutorReviewForm
                endpoint={`/api/admin/tutors/${id}/review`}
                views={views}
                today={todayInVietnam()}
                editable={status === "REVIEWING"}
                lockedReason={
                  status === "NEW" ? t.review.lockedNew : t.review.locked
                }
              />
            </Section>

            <Section
              title={t.detail.intro.title}
              description={t.detail.intro.description}
            >
              <div className={detail.intro}>
                {item.hasPhoto ? (
                  // Served by an admin-only route with the session cookie,
                  // so it is not passed through the image optimiser.
                  <Image
                    unoptimized
                    className={detail.introPhoto}
                    src={`/api/admin/tutors/${id}/photo`}
                    alt={t.detail.intro.photo(item.fullName)}
                    width={112}
                    height={112}
                  />
                ) : (
                  <span className={detail.introPhotoEmpty}>
                    {t.detail.intro.noPhoto}
                  </span>
                )}
                <div className={detail.introCopy}>
                  {item.headline && <strong>{item.headline}</strong>}
                  <p>{item.experienceNote || t.detail.intro.missing}</p>
                </div>
              </div>
            </Section>

            <Section
              title={t.detail.teaching.title}
              description={t.detail.teaching.description}
            >
              <Fields
                items={[
                  {
                    label: t.detail.teaching.education,
                    value: [
                      item.education
                        ? labelOf(labels.education, item.education)
                        : "",
                      item.major,
                      item.school,
                    ]
                      .filter(Boolean)
                      .join(" · "),
                  },
                  {
                    label: t.detail.teaching.certificates,
                    value: item.certificateList?.length
                      ? item.certificateList
                          .map((cert) =>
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
                          .join("; ")
                      : (item.certificates ?? ""),
                  },
                  {
                    label: t.detail.teaching.areas,
                    value: joined(labels.teachingArea, item.teachingAreas),
                  },
                  {
                    label: t.detail.teaching.levels,
                    value: joined(labels.tutorLevel, item.learnerLevels),
                  },
                  {
                    label: t.detail.teaching.format,
                    value: labelOf(labels.format, item.format),
                  },
                  {
                    label: t.detail.teaching.experience,
                    value: labelOf(labels.experience, item.experience),
                  },
                  {
                    label: t.detail.teaching.fee,
                    value: moneyText(item.expectedFee, locale) ?? t.negotiable,
                  },
                ]}
              />
              <MoreDetails locale={locale}>
                <Fields
                  items={[
                    ...(item.otherTeachingArea
                      ? [
                          {
                            label: t.detail.teaching.other,
                            value: item.otherTeachingArea,
                          },
                        ]
                      : []),
                    { label: t.detail.teaching.place, value: item.area ?? "" },
                    {
                      label: t.detail.teaching.slots,
                      value: joined(labels.slot, item.availabilitySlots),
                    },
                  ]}
                />
              </MoreDetails>
            </Section>

            <Section title={records.contact.title}>
              <Fields
                items={[
                  {
                    label: records.contact.email,
                    value: item.email ? (
                      <span className={detail.inlineValue}>
                        {item.email}
                        <CopyButton
                          value={item.email}
                          label={records.contact.copyEmail}
                        />
                      </span>
                    ) : (
                      ""
                    ),
                  },
                  {
                    label: records.contact.phone,
                    value: item.phone ? (
                      <span className={detail.inlineValue}>
                        {item.phone}
                        {item.phoneHasZalo && <Muted> · Zalo</Muted>}
                        <CopyButton
                          value={item.phone}
                          label={records.contact.copyPhone}
                        />
                      </span>
                    ) : (
                      ""
                    ),
                  },
                  {
                    label: records.contact.channel,
                    value: labelOf(labels.channel, item.preferredChannel),
                  },
                  {
                    label: records.contact.consent,
                    value: formatDateTime(item.consentAt),
                  },
                ]}
              />
              <p className={detail.note}>{t.detail.privacy}</p>
            </Section>

            <Section
              title={t.detail.connections.title}
              description={t.detail.connections.description}
            >
              {connections.length ? (
                <div className={list.tableWrap}>
                  <table className={`${list.table} ${list.compact}`}>
                    <thead>
                      <tr>
                        <th scope="col">{t.detail.connections.learner}</th>
                        <th scope="col">{t.detail.connections.status}</th>
                        <th scope="col" className={list.end}>
                          {t.detail.connections.updated}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {connections.map((connection) => (
                        <tr key={String(connection._id)}>
                          <td>
                            <PrimaryCell
                              href={`/admin/connections/${String(connection._id)}`}
                              title={connection.otherName}
                            />
                          </td>
                          <td>
                            <StatusBadge
                              kind="connection"
                              locale={locale}
                              status={connection.status}
                            />
                          </td>
                          <td className={list.end}>
                            <Ago
                              value={connection.statusUpdatedAt}
                              now={now}
                              locale={locale}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <ListEmpty title={t.detail.connections.emptyTitle}>
                  {t.detail.connections.emptyBody}
                </ListEmpty>
              )}
            </Section>

            <Activity items={activity} now={now} locale={locale} />
          </>
        }
        aside={
          <>
            <Properties
              locale={locale}
              items={[
                {
                  label: t.detail.status,
                  value: (
                    <StatusBadge kind="tutor" status={status} locale={locale} />
                  ),
                },
                {
                  label: t.detail.accepting,
                  value: <AvailabilitySelect id={id} current={accepting} />,
                },
                {
                  label: t.detail.verification,
                  value: t.reviewed(reviewChecks.length - missing.length),
                },
              ]}
            />
            {(status === "ELIGIBLE" || access.state !== "none") && (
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
          </>
        }
      />
    </>
  );
}
