import { Ban, Circle, CircleCheck } from "lucide-react";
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
  Panel,
  Properties,
  Section,
  detailStyles as detail,
  type ActivityItem,
} from "@/features/admin/components/detail-view";
import { ConnectionsIcon } from "@/features/admin/components/icons";
import { Ago, renderTime } from "@/features/admin/components/list-view";
import {
  AgreementPanel,
  FeePanel,
} from "@/features/admin/components/operation-forms";
import {
  CardIcon,
  PersonIcon,
  RecordCard,
} from "@/features/admin/components/record-card";
import { RecordTabs } from "@/features/admin/components/record-tabs";
import rec from "@/features/admin/components/tutor-profile.module.css";
import { ErrorNotice } from "@/features/admin/components/ui";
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
import { formatDate, formatDateTime } from "@/shared/lib/format";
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

  // Money owed comes first: "started" then moves into the menu.
  const feeDue =
    Boolean(connection.confirmedAt) && connection.paymentStatus !== "PAID";
  const agreement = (at?: Date | string | null) => (
    <span className={`${rec.agree} ${at ? rec.agreed : ""}`}>
      {at ? (
        <CircleCheck size={16} aria-hidden="true" />
      ) : (
        <Circle size={16} aria-hidden="true" />
      )}
      {at ? (
        <span title={formatDateTime(at)}>{t.agreement.on(formatDate(at))}</span>
      ) : (
        t.agreement.none
      )}
    </span>
  );
  // What each side said, beside the result of the same criterion.
  const values: Record<string, [string, string]> =
    request && tutor
      ? {
          content: [
            labelOf(labels.goal, request.goal),
            joined(labels.teachingArea, tutor.teachingAreas),
          ],
          level: [
            labelOf(labels.level, request.currentLevel),
            joined(labels.tutorLevel, tutor.learnerLevels),
          ],
          format: [
            labelOf(labels.format, request.format),
            labelOf(labels.format, tutor.format),
          ],
          slots: [
            request.availabilitySlots?.length
              ? joined(labels.slot, request.availabilitySlots)
              : request.availability,
            joined(labels.slot, tutor.availabilitySlots),
          ],
          fee: [
            request.budgetMax != null
              ? requests.match.budget(
                  moneyText(request.budgetMax, locale) ?? "",
                )
              : requests.match.noBudget,
            moneyText(tutor.expectedFee, locale) ??
              adminMessages[locale].tutors.negotiable,
          ],
        }
      : {};
  const info = (
    <>
      <Section
        title={people.title}
        action={
          <AgreementPanel
            id={id}
            revision={connection.operationsRevision || 0}
            learnerAt={iso(connection.learnerConfirmedAt)}
            tutorAt={iso(connection.tutorConfirmedAt)}
            status={status}
          />
        }
        description={
          status === "REVIEWING" ? t.agreement.introduceFirst : undefined
        }
      >
        <ul className={rec.rows}>
          <li>
            <PersonIcon tone="learner" />
            <div className={rec.rowCopy}>
              <h3>
                {request ? (
                  <Link href={`/admin/requests/${String(request._id)}`}>
                    {request.fullName}
                  </Link>
                ) : (
                  people.noRequest
                )}
              </h3>
              <p>
                {people.learner}
                {request?.phone ? ` · ${request.phone}` : ""}
              </p>
            </div>
            {agreement(connection.learnerConfirmedAt)}
          </li>
          <li>
            <PersonIcon tone="tutor" />
            <div className={rec.rowCopy}>
              <h3>
                {tutor ? (
                  <Link href={`/admin/tutors/${String(tutor._id)}`}>
                    {tutor.fullName}
                  </Link>
                ) : (
                  people.noTutor
                )}
              </h3>
              <p>
                {people.tutor}
                {tutor?.phone ? ` · ${tutor.phone}` : ""}
              </p>
            </div>
            {agreement(connection.tutorConfirmedAt)}
          </li>
        </ul>
      </Section>
      {checks.length > 0 && (
        <Section title={t.detail.compare.title}>
          <table className={rec.match}>
            <thead>
              <tr>
                <th scope="col">{t.detail.compare.criterion}</th>
                <th scope="col">{people.learner}</th>
                <th scope="col">{people.tutor}</th>
                <th scope="col">{t.detail.compare.result}</th>
              </tr>
            </thead>
            <tbody>
              {checks.map((check) => (
                <tr key={check.key}>
                  <th scope="row">{check.label}</th>
                  <td data-label={people.learner}>
                    {values[check.key]?.[0] || "—"}
                  </td>
                  <td data-label={people.tutor}>
                    {values[check.key]?.[1] || "—"}
                  </td>
                  <td>
                    <span
                      title={check.detail}
                      className={`${detail.pill} ${check.state === "match" ? detail.pillGood : check.state === "mismatch" ? detail.pillWarn : ""}`}
                    >
                      {requests.match.states[check.state]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}
    </>
  );
  return (
    <>
      <RecordCard
        back={{
          href: "/admin/connections",
          label: shell.pages.connections.title,
        }}
        icon={
          <CardIcon tone="neutral">
            <ConnectionsIcon size={34} />
          </CardIcon>
        }
        title={t.pair(learnerName, tutorName)}
        pill={{
          label: statusLabel("connection", status, statuses),
          tone:
            status === "CONFIRMED" || status === "STARTED"
              ? "good"
              : status === "DECLINED"
                ? undefined
                : "warn",
        }}
        headline={
          <>
            {request ? `${labelOf(labels.goal, request.goal)} · ` : ""}
            {t.columns.updated.toLowerCase()}{" "}
            <span className={rec.lower}>
              <Ago
                value={connection.statusUpdatedAt}
                now={now}
                locale={locale}
              />
            </span>
          </>
        }
        steps={
          status === "DECLINED"
            ? undefined
            : {
                label: t.detail.progress,
                names: STEPS.map((step) =>
                  statusLabel("connection", step, statuses),
                ),
                current: stepIndex,
              }
        }
        actions={
          <StatusActions
            kind="connection"
            endpoint={`/api/admin/connections/${id}/status`}
            current={status}
            options={statusOptions("connection", status, statuses)}
            primary={feeDue ? undefined : NEXT[status]}
            help={{
              INTRODUCED: t.detail.help.introduced,
              STARTED: t.detail.help.started,
              DECLINED: t.detail.help.declined,
            }}
          />
        }
      />
      {status === "DECLINED" && (
        <p className={detail.declined}>
          <Ban size={15} aria-hidden="true" />
          {t.detail.declined}
        </p>
      )}
      <RecordTabs
        label={t.detail.tabsLabel}
        tabs={[
          { key: "info", label: t.detail.tabs.info, content: info },
          {
            key: "activity",
            label: t.detail.tabs.activity,
            content: <Activity items={activity} now={now} locale={locale} />,
          },
        ]}
        aside={
          <aside className={rec.aside} aria-label={records.properties}>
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
            <Properties
              title={t.detail.codes}
              items={[
                { label: people.learner, value: connection.requestCode },
                { label: people.tutor, value: connection.tutorCode },
              ]}
            />
          </aside>
        }
      />
    </>
  );
}
