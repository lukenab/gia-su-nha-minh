import { requireAdminPage } from "@/features/admin-auth/server/guard";
import { ExportButton } from "@/features/admin/components/export-button";
import {
  BudgetIcon,
  ClockIcon,
  InfoIcon,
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
  FeeTag,
  ListEmpty,
  ListFrame,
  ListTabs,
  PersonChip,
  PrimaryCell,
  TwoLine,
  listStyles as list,
  renderTime,
} from "@/features/admin/components/list-view";
import {
  ErrorNotice,
  PageHeader,
  StatusBadge,
  hrefWith,
} from "@/features/admin/components/ui";
import { moneyText, statusLabelSet } from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import {
  countConnectionTabs,
  listConnections,
} from "@/features/admin/server/queries";
import {
  PAGE_SIZE,
  PAGE_SIZES,
  parseConnectionListParams,
} from "@/features/admin/validation";
import { connectionStatuses } from "@/shared/lib/workflow";

export const dynamic = "force-dynamic";

const PATH = "/admin/connections";

export default async function ConnectionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminPage();
  const params = parseConnectionListParams(await searchParams);
  const locale = await getAdminLocale();
  const { connections: t, records, shell } = adminMessages[locale];
  let data: {
    result: Awaited<ReturnType<typeof listConnections>>;
    counts: Record<string, number>;
  } | null = null;
  try {
    const [result, counts] = await Promise.all([
      listConnections(actor, params),
      countConnectionTabs(actor, params),
    ]);
    data = { result, counts };
  } catch {
    data = null;
  }

  const kept = {
    q: params.q,
    status: params.status,
    confirmed: params.confirmed,
    size: params.size === PAGE_SIZE ? undefined : params.size,
  };
  const filtered = Boolean(params.q || params.status || params.confirmed);
  const now = renderTime();

  return (
    <>
      <PageHeader
        title={shell.pages.connections.title}
        description={t.description}
        actions={<ExportButton kind="connections" />}
      />
      {!data ? (
        <ErrorNotice>{t.loadListError}</ErrorNotice>
      ) : (
        <>
          <ListTabs
            label={t.filter.payment}
            tabs={[
              {
                key: "all",
                label: t.views.all,
                count: data.counts.all ?? 0,
                href: hrefWith(PATH, kept),
                active: !params.payment,
              },
              ...(
                [
                  { key: "UNPAID", label: t.views.due },
                  { key: "PAID", label: t.views.paid },
                  { key: "NOT_DUE", label: t.payment.NOT_DUE },
                ] as const
              ).map((tab) => ({
                key: tab.key,
                label: tab.label,
                count: data.counts[tab.key] ?? 0,
                href: hrefWith(PATH, kept, { payment: tab.key }),
                active: params.payment === tab.key,
              })),
            ]}
          />
          <ListFrame
            toolbar={
              <ListToolbar
                searchLabel={records.list.search.label}
                placeholder={records.list.search.placeholder}
                clearKeys={["q", "status", "confirmed"]}
                selects={[
                  {
                    name: "status",
                    label: t.filter.status,
                    allLabel: t.filter.anyStatus,
                    options: connectionStatuses.map((value) => ({
                      value,
                      label: statusLabelSet(locale).connection[value],
                    })),
                  },
                  {
                    name: "confirmed",
                    label: t.filter.confirmed,
                    allLabel: t.filter.anyConfirmed,
                    options: [{ value: "1", label: t.filter.bothConfirmed }],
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
                size={params.size}
                sizes={PAGE_SIZES}
                noun={[t.noun.one, t.noun.many]}
              />
            }
          >
            {data.result.items.length ? (
              <table className={list.table}>
                <thead>
                  <tr>
                    <ColumnHead icon={UserIcon}>{t.columns.learner}</ColumnHead>
                    <ColumnHead icon={TutorsIcon}>{t.columns.tutor}</ColumnHead>
                    <ColumnHead icon={InfoIcon}>{t.columns.status}</ColumnHead>
                    <ColumnHead icon={BudgetIcon}>
                      {t.columns.payment}
                    </ColumnHead>
                    <ColumnHead icon={ClockIcon} end>
                      {t.columns.updated}
                    </ColumnHead>
                  </tr>
                </thead>
                <tbody>
                  {data.result.items.map((item) => (
                    <tr key={String(item._id)}>
                      <td>
                        <PrimaryCell
                          icon={UserIcon}
                          href={`${PATH}/${String(item._id)}`}
                          title={item.learnerName}
                          subtitle={item.requestCode}
                        />
                      </td>
                      <td>
                        <PersonChip
                          icon={TutorsIcon}
                          tone="blue"
                          title={item.tutorCode}
                        >
                          {item.tutorName}
                        </PersonChip>
                      </td>
                      <td>
                        <StatusBadge
                          kind="connection"
                          status={item.status}
                          locale={locale}
                        />
                      </td>
                      <td>
                        {item.paymentStatus === "PAID" ? (
                          <FeeTag paid>
                            {t.payment.PAID} ·{" "}
                            {moneyText(item.feeAmount, locale)}
                          </FeeTag>
                        ) : item.confirmedAt ? (
                          <FeeTag paid={false}>
                            {t.payment.UNPAID} ·{" "}
                            {moneyText(item.feeAmount, locale)}
                          </FeeTag>
                        ) : (
                          <Empty>{t.payment.NOT_DUE}</Empty>
                        )}
                      </td>
                      <td className={list.end}>
                        <TwoLine
                          main={
                            <Ago
                              value={item.statusUpdatedAt}
                              now={now}
                              locale={locale}
                            />
                          }
                          sub={item.statusUpdatedBy}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <ListEmpty
                title={
                  filtered || params.payment
                    ? t.empty.filteredTitle
                    : t.empty.title
                }
              >
                {filtered || params.payment
                  ? t.empty.filteredBody
                  : t.empty.body}
              </ListEmpty>
            )}
          </ListFrame>
        </>
      )}
    </>
  );
}
