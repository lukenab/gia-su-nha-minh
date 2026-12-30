import { accountStates } from "@/features/accounts/manage";
import { accountRoles } from "@/features/accounts/roles";
import {
  listAccounts,
  listAdministrators,
  type AccountRow,
} from "@/features/accounts/server/manage";
import { requireAdminPage } from "@/features/admin-auth/server/guard";
import {
  ClockIcon,
  InfoIcon,
  LockIcon,
  MailIcon,
  TutorsIcon,
  UserIcon,
} from "@/features/admin/components/icons";
import {
  ListPager,
  ListToolbar,
} from "@/features/admin/components/list-controls";
import {
  Ago,
  ColumnHead,
  Empty,
  ListEmpty,
  ListFrame,
  ListTabs,
  PrimaryCell,
  RoleTag,
  listStyles as list,
  renderTime,
} from "@/features/admin/components/list-view";
import {
  AccountBadge,
  ErrorNotice,
  PageHeader,
  hrefWith,
} from "@/features/admin/components/ui";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { getDisplayPreferences } from "@/features/admin/server/preferences";
import { parseAccountListParams } from "@/features/admin/validation";

export const dynamic = "force-dynamic";

const PATH = "/admin/accounts";
const DAY = 864e5;

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminPage();
  const { rows } = await getDisplayPreferences();
  const params = parseAccountListParams(await searchParams, rows);
  const locale = await getAdminLocale();
  const { accounts: t, shell } = adminMessages[locale];
  const showAdmins = params.state === "admins";
  let data: Awaited<ReturnType<typeof listAccounts>> | null = null;
  let admins: Awaited<ReturnType<typeof listAdministrators>> = [];
  try {
    [data, admins] = await Promise.all([
      listAccounts(actor, params),
      showAdmins ? listAdministrators(actor) : [],
    ]);
  } catch {
    data = null;
  }

  const kept = { q: params.q, role: params.role };
  const filtered = Boolean(params.q || params.role);
  const now = renderTime();
  const lastLogin = (value: Date | null) =>
    value ? (
      <Ago value={value} now={now} locale={locale} />
    ) : (
      <Empty>{t.never}</Empty>
    );
  const hintOf = (row: AccountRow) => {
    if (row.state === "needs") return { hint: t.hints[row.role] };
    if (!row.until) return {};
    const left = row.until.getTime() - now;
    if (left <= 0) return { hint: t.hints.expired, late: true };
    return {
      hint:
        left < DAY ? t.hints.lastDay : t.hints.daysLeft(Math.floor(left / DAY)),
    };
  };

  return (
    <>
      <PageHeader
        title={shell.pages.accounts.title}
        description={t.description}
      />
      {!data ? (
        <ErrorNotice>{t.loadListError}</ErrorNotice>
      ) : (
        <>
          <ListTabs
            label={t.views.label}
            tabs={[
              {
                key: "all",
                label: t.views.all,
                count: data.counts.all,
                href: hrefWith(PATH, kept),
                active: !params.state,
              },
              ...accountStates.map((state) => ({
                key: state,
                label: t.states[state],
                count: data.counts[state],
                href: hrefWith(PATH, kept, { state }),
                active: params.state === state,
              })),
              {
                key: "admins",
                label: t.views.admins,
                count: data.counts.admins,
                href: hrefWith(PATH, { state: "admins" }),
                active: showAdmins,
              },
            ]}
          />
          {showAdmins ? (
            <ListFrame toolbar={<p className={list.info}>{t.admins.note}</p>}>
              <table className={list.table}>
                <thead>
                  <tr>
                    <ColumnHead icon={UserIcon}>{t.columns.account}</ColumnHead>
                    <ColumnHead icon={MailIcon}>{t.columns.email}</ColumnHead>
                    <ColumnHead icon={InfoIcon}>{t.columns.status}</ColumnHead>
                    <ColumnHead icon={LockIcon} wideOnly>
                      {t.columns.method}
                    </ColumnHead>
                    <ColumnHead icon={ClockIcon} end>
                      {t.columns.lastLogin}
                    </ColumnHead>
                  </tr>
                </thead>
                <tbody>
                  {admins.map((admin) => (
                    <tr key={admin.email}>
                      <td>
                        <PrimaryCell
                          icon={UserIcon}
                          title={admin.name || t.noName}
                        />
                      </td>
                      <td>
                        <Empty>{admin.email}</Empty>
                      </td>
                      <td>
                        <AccountBadge
                          state={admin.lastLoginAt ? "active" : "needs"}
                        >
                          {admin.lastLoginAt ? t.admins.used : t.admins.unused}
                        </AccountBadge>
                      </td>
                      <td className={list.wideOnly}>
                        <Empty>
                          {t.methods[
                            admin.lastLoginMethod as keyof typeof t.methods
                          ] ?? "—"}
                        </Empty>
                      </td>
                      <td className={list.end}>
                        {lastLogin(admin.lastLoginAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ListFrame>
          ) : (
            <ListFrame
              toolbar={
                <ListToolbar
                  searchLabel={t.search.label}
                  placeholder={t.search.placeholder}
                  filters={[
                    {
                      name: "role",
                      label: t.filter.role,
                      allLabel: t.filter.anyRole,
                      options: accountRoles.map((value) => ({
                        value,
                        label: t.roles[value],
                      })),
                    },
                  ]}
                />
              }
              footer={
                <ListPager
                  first={data.result.first}
                  last={data.result.last}
                  total={data.result.total}
                  page={data.result.page}
                  pages={data.result.pages}
                  rows={params.size}
                  noun={[t.noun.one, t.noun.many]}
                />
              }
            >
              {data.result.items.length ? (
                <table className={list.table}>
                  <thead>
                    <tr>
                      <ColumnHead icon={UserIcon}>
                        {t.columns.account}
                      </ColumnHead>
                      <ColumnHead icon={MailIcon} wideOnly>
                        {t.columns.email}
                      </ColumnHead>
                      <ColumnHead icon={TutorsIcon}>
                        {t.columns.role}
                      </ColumnHead>
                      <ColumnHead icon={InfoIcon}>
                        {t.columns.status}
                      </ColumnHead>
                      <ColumnHead icon={ClockIcon} end>
                        {t.columns.lastLogin}
                      </ColumnHead>
                    </tr>
                  </thead>
                  <tbody>
                    {data.result.items.map((row) => (
                      <tr key={row.key}>
                        <td>
                          <PrimaryCell
                            icon={row.role === "tutor" ? TutorsIcon : UserIcon}
                            href={row.href}
                            title={row.name || row.email}
                          />
                        </td>
                        <td className={list.wideOnly}>
                          <Empty>{row.email || "—"}</Empty>
                        </td>
                        <td>
                          <RoleTag role={row.role}>{t.roles[row.role]}</RoleTag>
                        </td>
                        <td>
                          <AccountBadge state={row.state} {...hintOf(row)}>
                            {t.states[row.state]}
                          </AccountBadge>
                        </td>
                        <td className={list.end}>
                          {lastLogin(row.lastLoginAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <ListEmpty
                  title={
                    filtered
                      ? t.empty.filteredTitle
                      : params.state
                        ? t.empty.tabTitle
                        : t.empty.title
                  }
                >
                  {filtered
                    ? t.empty.filteredBody
                    : params.state
                      ? undefined
                      : t.empty.body}
                </ListEmpty>
              )}
            </ListFrame>
          )}
        </>
      )}
    </>
  );
}
