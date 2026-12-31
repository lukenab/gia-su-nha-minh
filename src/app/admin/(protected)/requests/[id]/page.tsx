import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAdminPage } from "@/features/admin-auth/server/guard";
import {
  AssigneeSelect,
  CopyCode,
  StatusActions,
} from "@/features/admin/components/detail-controls";
import {
  Activity,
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
  PersonIcon,
  PhoneItem,
  RecordCard,
} from "@/features/admin/components/record-card";
import { RecordTabs } from "@/features/admin/components/record-tabs";
import styles from "@/features/admin/components/tutor-profile.module.css";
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

/** The usual way of a request; a closed one has left it. */
const STEPS: LearnerStatus[] = [
  "NEW",
  "CONTACTED",
  "SEARCHING",
  "INTRODUCED",
  "STARTED",
];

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
  let connections: Awaited<ReturnType<typeof connectionsForRequest>>;
  let operators: Awaited<ReturnType<typeof listOperators>>;
  let settings: Awaited<ReturnType<typeof getAdminSettings>>;
  try {
    [item, operators, settings, connections] = await Promise.all([
      getRequest(actor, id),
      listOperators(actor),
      getAdminSettings(actor),
      connectionsForRequest(actor, id),
    ]);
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

  const needsTab = (
    <>
      <Section title={t.needs.title}>
        <Facts
          items={[
            { label: t.needs.goal, value: labelOf(labels.goal, item.goal) },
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
            { label: t.needs.schedule, value: slots ?? item.availability },
            {
              label: t.needs.start,
              value: item.startTime
                ? labelOf(labels.start, item.startTime)
                : "",
            },
            ...(item.concerns?.length
              ? [
                  {
                    label: t.needs.concerns,
                    value: item.concerns
                      .map((v) => labelOf(labels.concern, v))
                      .join(", "),
                  },
                ]
              : []),
            ...(slots && item.availability && item.availability !== slots
              ? [{ label: t.needs.scheduleNote, value: item.availability }]
              : []),
            ...(item.location
              ? [{ label: t.needs.area, value: item.location }]
              : []),
          ]}
        />
      </Section>
      {item.notes && (
        <Section title={t.needs.notes}>
          <p className={styles.intro}>{item.notes}</p>
        </Section>
      )}
      <Section title={records.contact.title}>
        <Facts
          items={[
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
            {
              label: t.code,
              value: (
                <span className={detail.inlineValue}>
                  {item.referenceCode}
                  <CopyCode value={item.referenceCode} />
                </span>
              ),
            },
          ]}
        />
        <p className={detail.note}>{t.privacy}</p>
      </Section>
    </>
  );
  const tutorsTab = (
    <Section title={t.connections.title}>
      {connections.length ? (
        <ul className={styles.rows}>
          {connections.map((connection) => (
            <li key={String(connection._id)}>
              <PersonIcon tone="tutor" />
              <div className={styles.rowCopy}>
                <h3>
                  <Link href={`/admin/connections/${String(connection._id)}`}>
                    {connection.otherName}
                  </Link>
                </h3>
                <p>
                  {t.connections.updated}{" "}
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
        <ListEmpty title={t.connections.emptyTitle}>
          {canConnect
            ? t.connections.emptyBody
            : status === "NEW"
              ? t.connections.contactFirst
              : t.connections.closed}
        </ListEmpty>
      )}
    </Section>
  );
  return (
    <>
      <RecordCard
        back={{ href: "/admin/requests", label: shell.pages.requests.title }}
        icon={<CardIcon tone="learner" />}
        title={item.fullName}
        pill={{
          label: statusLabel("learner", status, statuses),
          tone:
            status === "NEW"
              ? "warn"
              : status === "STARTED"
                ? "good"
                : undefined,
        }}
        headline={
          <>
            {labelOf(labels.goal, item.goal)} · {t.received.toLowerCase()}{" "}
            <span className={styles.lower}>
              <Ago value={item.createdAt} now={now} locale={locale} />
            </span>
          </>
        }
        reach={
          <>
            <PhoneItem
              phone={item.phone}
              copyLabel={records.contact.copyPhone}
            />
            <MailItem
              email={item.email}
              copyLabel={records.contact.copyEmail}
            />
          </>
        }
        steps={
          status === "CLOSED"
            ? undefined
            : {
                label: t.progress,
                names: STEPS.map((step) =>
                  statusLabel("learner", step, statuses),
                ),
                current: STEPS.indexOf(status),
              }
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
      <RecordTabs
        label={t.tabsLabel}
        tabs={[
          { key: "needs", label: t.tabs.needs, content: needsTab },
          {
            key: "tutors",
            label: t.tabs.tutors,
            state: connections.length ? String(connections.length) : undefined,
            content: tutorsTab,
          },
          {
            key: "activity",
            label: t.tabs.activity,
            content: <Activity items={activity} now={now} locale={locale} />,
          },
        ]}
        aside={
          <aside className={styles.aside} aria-label={t.handling}>
            <Properties
              title={t.handling}
              items={[
                {
                  label: t.deadline(settings.responseHours),
                  value: <SlaBadge sla={sla} locale={locale} />,
                },
                ...(item.contactedAt
                  ? [
                      {
                        label: t.contacted,
                        value: formatDateTime(item.contactedAt),
                      },
                    ]
                  : []),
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
          </aside>
        }
      />
    </>
  );
}
