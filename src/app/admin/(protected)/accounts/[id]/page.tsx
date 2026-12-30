import Link from "next/link";
import { notFound } from "next/navigation";

import { getAccountDetail } from "@/features/accounts/server/manage";
import { requireAdminPage } from "@/features/admin-auth/server/guard";
import { AccountAccessPanel } from "@/features/admin/components/account-access";
import { AccountActions } from "@/features/admin/components/account-actions";
import {
  Activity,
  DetailHeader,
  DetailLayout,
  Fields,
  Panel,
  Properties,
  Section,
  detailStyles as detail,
  type ActivityItem,
} from "@/features/admin/components/detail-view";
import { renderTime } from "@/features/admin/components/list-view";
import {
  AccountBadge,
  ErrorNotice,
  adminStyles as styles,
} from "@/features/admin/components/ui";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { objectIdSchema } from "@/features/admin/validation";
import { formatDateTime } from "@/shared/lib/format";

export const dynamic = "force-dynamic";

const PATH = "/admin/accounts";

const KINDS = {
  issued: "created",
  resent: "created",
  linked: "created",
  activated: "review",
  password_link: "note",
  suspended: "status",
  restored: "status",
} as const;

export default async function AccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminPage();
  const { id } = await params;
  const locale = await getAdminLocale();
  const { accounts: t, records, shell } = adminMessages[locale];
  if (!objectIdSchema.safeParse(id).success) notFound();
  let account: Awaited<ReturnType<typeof getAccountDetail>>;
  try {
    account = await getAccountDetail(actor, id);
  } catch {
    return <ErrorNotice>{t.loadError}</ErrorNotice>;
  }
  if (!account) notFound();

  const { role, state, email } = account;
  const name = account.name || email;
  const isTutor = role === "tutor";
  const method =
    t.methods[account.lastLoginMethod as keyof typeof t.methods] ?? "";
  const activity = account.history.map((entry): ActivityItem => ({
    kind: KINDS[entry.action],
    at: entry.at,
    by: entry.by || name,
    note: entry.note,
    text: t.history[entry.action],
  }));

  return (
    <>
      <DetailHeader
        back={{ href: PATH, label: shell.pages.accounts.title }}
        title={name}
        code={email}
        copyLabel={records.contact.copyEmail}
        meta={t.roles[role]}
        actions={
          <AccountActions
            id={id}
            email={email}
            state={state}
            record={
              account.records[0] && {
                label: isTutor ? t.actions.openTutor : t.actions.openRequest,
                href: account.records[0].href,
              }
            }
          />
        }
      />
      <DetailLayout
        locale={locale}
        main={
          <>
            <Section title={t.detail.signIn}>
              <Fields
                items={[
                  { label: t.detail.email, value: email },
                  {
                    label: t.detail.password,
                    value: account.hasPassword
                      ? t.detail.passwordSet
                      : t.detail.passwordNone,
                  },
                  {
                    label: t.detail.activatedAt,
                    value: account.activatedAt
                      ? formatDateTime(account.activatedAt)
                      : t.detail.notActivated,
                  },
                  {
                    label: t.detail.lastLogin,
                    value: !account.lastLoginAt
                      ? t.never
                      : method
                        ? t.detail.lastLoginWith(
                            formatDateTime(account.lastLoginAt),
                            method,
                          )
                        : formatDateTime(account.lastLoginAt),
                  },
                ]}
              />
            </Section>
            <Section title={t.detail.records}>
              <Fields
                items={[
                  {
                    label: isTutor
                      ? t.detail.tutorRecord
                      : t.detail.learnerRecord,
                    value: account.records.length
                      ? account.records.map((record, index) => (
                          <span key={record.href}>
                            {index > 0 && ", "}
                            <Link className={styles.link} href={record.href}>
                              {record.code}
                            </Link>
                          </span>
                        ))
                      : null,
                  },
                  {
                    label: isTutor
                      ? t.detail.tutorConnected
                      : t.detail.learnerConnected,
                    value: String(account.connected),
                  },
                ]}
              />
            </Section>
            <Activity
              title={t.history.title}
              items={activity}
              now={renderTime()}
              locale={locale}
            />
          </>
        }
        aside={
          <>
            <Properties
              locale={locale}
              title={t.detail.state}
              items={[
                {
                  label: t.columns.status,
                  value: (
                    <AccountBadge state={state}>{t.states[state]}</AccountBadge>
                  ),
                },
                { label: t.columns.role, value: t.roles[role] },
                { label: t.detail.issuedBy, value: account.invitedBy || "—" },
                {
                  label: t.detail.issuedAt,
                  value: account.issuedAt
                    ? formatDateTime(account.issuedAt)
                    : "—",
                },
              ]}
            />
            {state === "waiting" && (
              <Panel title={t.detail.link}>
                <AccountAccessPanel
                  endpoint={account.issueEndpoint ?? ""}
                  access={account.access}
                  defaultEmail={email}
                  canIssue={account.issueEndpoint !== null}
                  listHref={PATH}
                />
                {account.issueEndpoint === null && (
                  <p className={detail.blockHint}>{t.detail.cannotSend}</p>
                )}
              </Panel>
            )}
          </>
        }
      />
    </>
  );
}
