import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAdminPage } from "@/features/admin-auth/server/guard";
import {
  AssigneeSelect,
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
import {
  ErrorNotice,
  SlaBadge,
  StatusBadge,
} from "@/features/admin/components/ui";
import {
  moneyText,
  optionLabels,
  statusLabelSet,
} from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { labelOf } from "@/features/admin/labels";
import { listOperators } from "@/features/admin/server/operations";
import {
  connectionsForRequest,
  getRequest,
} from "@/features/admin/server/queries";
import { CONNECTABLE_REQUEST_STATUSES } from "@/features/admin/server/service";
import { getAdminSettings } from "@/features/admin/server/settings";
import { responseSlaMs } from "@/features/admin/settings";
import { formatDateTime } from "@/shared/lib/format";
import {
  normalizeStatus,
  responseSla,
  statusLabel,
  statusOptions,
  suggestRequestStatus,
  type LearnerStatus,
} from "@/shared/lib/workflow";

export const dynamic = "force-dynamic";

/** The usual next step when no connection suggests another one. */
const NEXT: Partial<Record<LearnerStatus, LearnerStatus>> = {
  NEW: "CONTACTED",
  INTRODUCED: "STARTED",
};

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminPage();
  const { id } = await params;
  const locale = await getAdminLocale();
  const { requests, records, shell } = adminMessages[locale];
  const t = requests.detail;
  const labels = optionLabels(locale);
  const statuses = statusLabelSet(locale);
  let item: Awaited<ReturnType<typeof getRequest>>;
  let connections: Awaited<ReturnType<typeof connectionsForRequest>> = [];
  let operators: Awaited<ReturnType<typeof listOperators>> = [];
  let settings: Awaited<ReturnType<typeof getAdminSettings>>;
  try {
    [item, operators, settings] = await Promise.all([
      getRequest(actor, id),
      listOperators(actor),
      getAdminSettings(actor),
    ]);
    if (item) connections = await connectionsForRequest(actor, id);
  } catch {
    return <ErrorNotice>{requests.loadError}</ErrorNotice>;
  }
  if (!item) notFound();

  const now = renderTime();
  const status = normalizeStatus("learner", item.status);
  const sla = responseSla({
    status,
    createdAt: item.createdAt,
    contactedAt: item.contactedAt,
    slaMs: responseSlaMs(settings),
  });
  const canConnect = CONNECTABLE_REQUEST_STATUSES.includes(status);
  const suggestion = suggestRequestStatus(
    status,
    connections.map((connection) => String(connection.status)),
  );
  const suggestionText =
    suggestion && t.suggestion[suggestion.to as keyof typeof t.suggestion];
  const options = statusOptions("learner", status, statuses);
  const primary = suggestion?.to ?? NEXT[status];
  const slots = item.availabilitySlots?.length
    ? item.availabilitySlots
        .map((slot) => labelOf(labels.slot, slot))
        .join(", ")
    : null;

  const nameOf = (email: string) =>
    operators.find((o) => o.email === email)?.name ?? email;
  const activity: ActivityItem[] = [
    { kind: "created", at: item.createdAt, text: t.activity.received },
    ...(item.statusHistory ?? []).map((entry): ActivityItem => ({
      kind: "status",
      at: entry.at,
      by: entry.by,
      note: entry.note,
      text: entry.from
        ? records.activity.moved(
            statusLabel("learner", entry.from, statuses),
            statusLabel("learner", entry.to, statuses),
          )
        : records.activity.set(statusLabel("learner", entry.to, statuses)),
    })),
    ...(item.assignmentHistory ?? []).map((entry): ActivityItem => ({
      kind: "assignment",
      at: entry.at,
      by: entry.by,
      text:
        !entry.to || entry.to === "Unassigned"
          ? t.activity.unassigned
          : t.activity.assigned(nameOf(entry.to)),
    })),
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
        back={{ href: "/admin/requests", label: shell.pages.requests.title }}
        title={item.fullName}
        code={item.referenceCode}
        meta={
          <>
            {t.received}{" "}
            <Ago value={item.createdAt} now={now} locale={locale} />
          </>
        }
        actions={
          <>
            {canConnect && (
              <Link
                className={`${detail.action} ${primary ? "" : detail.actionPrimary}`}
                href={`/admin/requests/${id}/match`}
              >
                {t.chooseTutor}
              </Link>
            )}
            <StatusActions
              kind="learner"
              endpoint={`/api/admin/requests/${id}/status`}
              current={status}
              options={options}
              primary={primary}
              help={{
                CONTACTED: t.help.contacted(settings.responseHours),
                CLOSED: t.help.closed,
              }}
            />
          </>
        }
      />

      <DetailLayout
        locale={locale}
        main={
          <>
            <Section title={t.needs.title}>
              <Fields
                items={[
                  {
                    label: t.needs.goal,
                    value: labelOf(labels.goal, item.goal),
                  },
                  {
                    label: t.needs.level,
                    value: labelOf(labels.level, item.currentLevel),
                  },
                  {
                    label: t.needs.format,
                    value: labelOf(labels.format, item.format),
                  },
                  {
                    label: t.needs.budget,
                    value: moneyText(item.budgetMax, locale) ?? "",
                  },
                  {
                    label: t.needs.schedule,
                    value: slots ?? item.availability,
                  },
                ]}
              />
              <MoreDetails locale={locale}>
                <Fields
                  items={[
                    {
                      label: t.needs.start,
                      value: item.startTime
                        ? labelOf(labels.start, item.startTime)
                        : "",
                    },
                    {
                      label: t.needs.concerns,
                      value: (item.concerns ?? [])
                        .map((value) => labelOf(labels.concern, value))
                        .join(", "),
                    },
                    ...(slots && item.availability !== slots
                      ? [
                          {
                            label: t.needs.scheduleNote,
                            value: item.availability,
                          },
                        ]
                      : []),
                    { label: t.needs.area, value: item.location ?? "" },
                    { label: t.needs.notes, value: item.notes ?? "" },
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
                    value: item.preferredChannel
                      ? labelOf(labels.channel, item.preferredChannel)
                      : "",
                  },
                  {
                    label: records.contact.consent,
                    value: formatDateTime(item.consentAt),
                  },
                ]}
              />
              <p className={detail.note}>{t.privacy}</p>
            </Section>

            <Section
              title={t.connections.title}
              description={
                canConnect
                  ? t.connections.open
                  : status === "NEW"
                    ? t.connections.contactFirst
                    : t.connections.closed
              }
            >
              {connections.length ? (
                <div className={list.tableWrap}>
                  <table className={`${list.table} ${list.compact}`}>
                    <thead>
                      <tr>
                        <th scope="col">{t.connections.tutor}</th>
                        <th scope="col">{t.connections.status}</th>
                        <th scope="col" className={list.end}>
                          {t.connections.updated}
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
                              subtitle={connection.tutorCode}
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
                <ListEmpty title={t.connections.emptyTitle}>
                  {t.connections.emptyBody}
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
                  label: t.status,
                  value: (
                    <StatusBadge
                      kind="learner"
                      status={status}
                      locale={locale}
                    />
                  ),
                },
                {
                  label: t.deadline(settings.responseHours),
                  value: <SlaBadge sla={sla} locale={locale} />,
                },
                {
                  label: records.assignee.label,
                  value: (
                    <AssigneeSelect
                      id={id}
                      current={item.assignedTo || ""}
                      operators={operators}
                    />
                  ),
                },
                {
                  label: t.contacted,
                  value: item.contactedAt ? (
                    formatDateTime(item.contactedAt)
                  ) : (
                    <Muted>{t.notRecorded}</Muted>
                  ),
                },
              ]}
            />
            {suggestion && (
              <p className={detail.suggestion}>{suggestionText}</p>
            )}
            <Panel title={records.note.title}>
              <NoteForm
                key={`${item.internalNoteUpdatedAt ?? "none"}`}
                endpoint={`/api/admin/requests/${id}/note`}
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
