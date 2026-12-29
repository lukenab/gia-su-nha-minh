import { Ban } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  getAccess,
  learnerMayHaveAccount,
} from "@/features/accounts/server/access";
import { requireAdminPage } from "@/features/admin-auth/server/guard";
import { AccountAccessPanel } from "@/features/admin/components/account-access";
import { StatusActions } from "@/features/admin/components/detail-controls";
import {
  Activity,
  DetailHeader,
  DetailLayout,
  Fields,
  Muted,
  Panel,
  Properties,
  Section,
  detailStyles as detail,
  type ActivityItem,
} from "@/features/admin/components/detail-view";
import { Ago, renderTime } from "@/features/admin/components/list-view";
import {
  AgreementPanel,
  FeePanel,
} from "@/features/admin/components/operation-forms";
import {
  ErrorNotice,
  StatusBadge,
  adminStyles as styles,
} from "@/features/admin/components/ui";
import {
  operationNote,
  operationText,
} from "@/features/admin/i18n/connection-history";
import {
  moneyText,
  optionLabels,
  statusLabelSet,
} from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { labelOf } from "@/features/admin/labels";
import { compareTutor } from "@/features/admin/matching";
import {
  connectionsForRequest,
  getConnection,
} from "@/features/admin/server/queries";
import {
  connectionStatuses,
  normalizeStatus,
  statusLabel,
  statusOptions,
  suggestRequestStatus,
  type ConnectionStatus,
} from "@/shared/lib/workflow";

export const dynamic = "force-dynamic";

const STEPS: ConnectionStatus[] = [
  "REVIEWING",
  "INTRODUCED",
  "CONFIRMED",
  "STARTED",
];

const NEXT: Partial<Record<ConnectionStatus, ConnectionStatus>> = {
  REVIEWING: "INTRODUCED",
  CONFIRMED: "STARTED",
};

const joined = (labels: Record<string, string>, values?: string[]) =>
  (values ?? []).map((value) => labelOf(labels, value)).join(", ");

const isStatus = (value?: string) =>
  (connectionStatuses as readonly string[]).includes(value ?? "");

export default async function ConnectionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminPage();
  const { id } = await params;
  const locale = await getAdminLocale();
  const { connections: t, records, requests, shell } = adminMessages[locale];
  const people = t.detail.people;
  const labels = optionLabels(locale);
  const statuses = statusLabelSet(locale);
  let data: Awaited<ReturnType<typeof getConnection>>;
  let siblings: Awaited<ReturnType<typeof connectionsForRequest>> = [];
  let access: Awaited<ReturnType<typeof getAccess>> = { state: "none" };
  try {
    data = await getConnection(actor, id);
    if (data) {
      const requestId = String(data.connection.request);
      [siblings, access] = await Promise.all([
        connectionsForRequest(actor, requestId),
        getAccess(actor, "learner", requestId),
      ]);
    }
  } catch {
    return <ErrorNotice>{t.loadError}</ErrorNotice>;
  }
  if (!data) notFound();

  const now = renderTime();
  const { connection, request, tutor } = data;
  const status = normalizeStatus("connection", connection.status);
  const mayHaveAccount = learnerMayHaveAccount(connection);
  const tutorStatus = tutor ? normalizeStatus("tutor", tutor.status) : null;
  const requestStatus = request
    ? normalizeStatus("learner", request.status)
    : null;
  const suggestion = requestStatus
    ? suggestRequestStatus(
        requestStatus,
        siblings.map((item) => String(item.status)),
      )
    : null;
  const suggestionTexts = requests.detail.suggestion;
  const suggestionText =
    suggestion &&
    suggestionTexts[suggestion.to as keyof typeof suggestionTexts];
  const checks =
    request && tutor
      ? compareTutor(
          {
            goal: request.goal,
            currentLevel: request.currentLevel,
            format: request.format,
            budgetMax: request.budgetMax,
            availabilitySlots: request.availabilitySlots,
          },
          tutor,
          locale,
        )
      : [];
  const stepIndex = STEPS.indexOf(status);
  const agreed =
    Number(Boolean(connection.learnerConfirmedAt)) +
    Number(Boolean(connection.tutorConfirmedAt));
  const fee =
    connection.paymentStatus === "PAID"
      ? t.payment.PAID
      : connection.confirmedAt
        ? t.payment.UNPAID
        : t.payment.NOT_DUE;
  const learnerName = request?.fullName ?? connection.requestCode;
  const tutorName = tutor?.fullName ?? connection.tutorCode;
  const iso = (value?: Date | string | null) =>
    value ? new Date(value).toISOString() : null;

  const activity: ActivityItem[] = [
    {
      kind: "created",
      at: connection.createdAt,
      by: connection.createdBy,
      text: t.activity.recorded,
    },
    ...(connection.history ?? [])
      .filter((entry) => entry.from)
      .map((entry): ActivityItem => ({
        kind: "status",
        at: entry.at,
        by: entry.by,
        note: operationNote(entry.note, locale),
        text: records.activity.moved(
          statusLabel("connection", entry.from, statuses),
          statusLabel("connection", entry.to, statuses),
        ),
      })),
    ...(connection.operationsHistory ?? []).map((entry): ActivityItem => ({
      kind:
        entry.to.includes("agreed") || entry.from === "Not confirmed"
          ? "agreement"
          : "payment",
      at: entry.at,
      by: entry.by,
      note: operationNote(entry.note, locale),
      text: isStatus(entry.to)
        ? statusLabel("connection", entry.to, statuses)
        : operationText(entry.to, locale),
    })),
  ];

  return (
    <>
      <DetailHeader
        back={{
          href: "/admin/connections",
          label: shell.pages.connections.title,
        }}
        title={`${learnerName} ↔ ${tutorName}`}
        code={`${connection.requestCode} ↔ ${connection.tutorCode}`}
        meta={
          <>
            {t.detail.recorded}{" "}
            <Ago value={connection.createdAt} now={now} locale={locale} />
          </>
        }
        actions={
          <StatusActions
            kind="connection"
            endpoint={`/api/admin/connections/${id}/status`}
            current={status}
            options={statusOptions("connection", status, statuses)}
            primary={NEXT[status]}
            help={{
              INTRODUCED: t.detail.help.introduced,
              STARTED: t.detail.help.started,
              DECLINED: t.detail.help.declined,
            }}
          />
        }
      />

      <DetailLayout
        locale={locale}
        main={
          <>
            <Section title={t.detail.progress}>
              {status === "DECLINED" ? (
                <p className={detail.declined}>
                  <Ban size={15} aria-hidden="true" />
                  {t.detail.declined}
                </p>
              ) : (
                <ol className={detail.stepper} aria-label={t.detail.progress}>
                  {STEPS.map((step, index) => (
                    <li
                      key={step}
                      className={
                        index < stepIndex
                          ? detail.stepDone
                          : index === stepIndex
                            ? detail.stepCurrent
                            : undefined
                      }
                      aria-current={index === stepIndex ? "step" : undefined}
                    >
                      {statuses.connection[step]}
                    </li>
                  ))}
                </ol>
              )}
              <div className={detail.blocks}>
                <AgreementPanel
                  id={id}
                  revision={connection.operationsRevision || 0}
                  learnerAt={iso(connection.learnerConfirmedAt)}
                  tutorAt={iso(connection.tutorConfirmedAt)}
                  status={status}
                />
                <FeePanel
                  id={id}
                  revision={connection.operationsRevision || 0}
                  status={connection.paymentStatus || "NOT_DUE"}
                  confirmedAt={iso(connection.confirmedAt)}
                  paidAt={iso(connection.paidAt)}
                  method={connection.paymentMethod || ""}
                  reference={connection.paymentReference || ""}
                  amount={connection.feeAmount}
                />
              </div>
            </Section>

            <Section title={people.title} description={people.description}>
              <div className={detail.compare}>
                <div>
                  <div className={detail.compareHead}>
                    <h3>{people.learner}</h3>
                    {request && (
                      <Link href={`/admin/requests/${String(request._id)}`}>
                        {people.openRequest} →
                      </Link>
                    )}
                  </div>
                  {request ? (
                    <Fields
                      items={[
                        { label: people.name, value: request.fullName },
                        {
                          label: people.goal,
                          value: labelOf(labels.goal, request.goal),
                        },
                        {
                          label: people.level,
                          value: labelOf(labels.level, request.currentLevel),
                        },
                        {
                          label: people.learnerFormat,
                          value: labelOf(labels.format, request.format),
                        },
                        {
                          label: people.schedule,
                          value: request.availabilitySlots?.length
                            ? joined(labels.slot, request.availabilitySlots)
                            : request.availability,
                        },
                        {
                          label: people.budget,
                          value: moneyText(request.budgetMax, locale),
                        },
                      ]}
                    />
                  ) : (
                    <Muted>{people.noRequest}</Muted>
                  )}
                </div>
                <div>
                  <div className={detail.compareHead}>
                    <h3>{people.tutor}</h3>
                    {tutor && (
                      <Link href={`/admin/tutors/${String(tutor._id)}`}>
                        {people.openTutor} →
                      </Link>
                    )}
                  </div>
                  {tutor ? (
                    <Fields
                      items={[
                        { label: people.name, value: tutor.fullName },
                        {
                          label: people.areas,
                          value: joined(
                            labels.teachingArea,
                            tutor.teachingAreas,
                          ),
                        },
                        {
                          label: people.tutorFormat,
                          value: labelOf(labels.format, tutor.format),
                        },
                        {
                          label: people.slots,
                          value: joined(labels.slot, tutor.availabilitySlots),
                        },
                        {
                          label: people.fee,
                          value:
                            moneyText(tutor.expectedFee, locale) ??
                            adminMessages[locale].tutors.negotiable,
                        },
                      ]}
                    />
                  ) : (
                    <Muted>{people.noTutor}</Muted>
                  )}
                </div>
              </div>
              {checks.length > 0 && (
                <ul className={styles.checks}>
                  {checks.map((check) => (
                    <li
                      key={check.key}
                      className={`${styles.check} ${check.state === "match" ? styles.checkMatch : check.state === "mismatch" ? styles.checkMismatch : ""}`}
                    >
                      <strong>
                        {check.label}
                        <span>{requests.match.states[check.state]}</span>
                      </strong>
                      <small>{check.detail}</small>
                    </li>
                  ))}
                </ul>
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
                    <StatusBadge
                      kind="connection"
                      status={status}
                      locale={locale}
                    />
                  ),
                },
                { label: t.detail.agreement, value: t.agreed(agreed) },
                { label: t.detail.fee, value: fee },
                {
                  label: t.detail.updated,
                  value: (
                    <>
                      <Ago
                        value={connection.statusUpdatedAt}
                        now={now}
                        locale={locale}
                      />
                      <Muted> · {connection.statusUpdatedBy}</Muted>
                    </>
                  ),
                },
                { label: t.detail.recordedBy, value: connection.createdBy },
              ]}
            />
            {request && (mayHaveAccount || access.state !== "none") && (
              <Panel title={records.access.learner}>
                <AccountAccessPanel
                  endpoint={`/api/admin/connections/${id}/account`}
                  access={access}
                  defaultEmail={request.email ?? ""}
                  canIssue={mayHaveAccount}
                />
              </Panel>
            )}
            {suggestion && request && (
              <p className={detail.suggestion}>
                {suggestionText}{" "}
                {t.detail.moveRequest(
                  statusLabel("learner", suggestion.to, statuses) ?? "",
                )}{" "}
                <Link href={`/admin/requests/${String(request._id)}`}>
                  {people.openRequest} →
                </Link>
              </p>
            )}
            {tutorStatus && tutorStatus !== "ELIGIBLE" && (
              <p className={detail.suggestion}>
                {t.detail.tutorChanged(
                  statusLabel("tutor", tutorStatus, statuses) ?? "",
                )}
              </p>
            )}
          </>
        }
      />
    </>
  );
}
