import Link from "next/link";

import { requireAdminPage } from "@/features/admin-auth/server/guard";
import { ExportButton } from "@/features/admin/components/export-button";
import {
  ClockIcon,
  GoalIcon,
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
  ListEmpty,
  ListFrame,
  ListTabs,
  PersonChip,
  PrimaryCell,
  SubjectTags,
  listStyles as list,
  renderTime,
} from "@/features/admin/components/list-view";
import {
  ErrorNotice,
  PageHeader,
  RequestStatus,
  hrefWith,
} from "@/features/admin/components/ui";
import { optionLabels, statusLabelSet } from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { labelOf } from "@/features/admin/labels";
import { listOperators } from "@/features/admin/server/operations";
import {
  countRequestTabs,
  listRequests,
} from "@/features/admin/server/queries";
import { getAdminSettings } from "@/features/admin/server/settings";
import { responseSlaMs } from "@/features/admin/settings";
import {
  PAGE_SIZE,
  PAGE_SIZES,
  REQUEST_STAGES,
  UNASSIGNED,
  parseRequestListParams,
  type RequestStage,
} from "@/features/admin/validation";
import { learnerStatuses } from "@/shared/lib/workflow";

export const dynamic = "force-dynamic";

const PATH = "/admin/requests";
const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

const STAGES = Object.keys(REQUEST_STAGES) as RequestStage[];

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminPage();
  const params = parseRequestListParams(await searchParams);
  const locale = await getAdminLocale();
  const { requests: t, records, shell } = adminMessages[locale];
  const labels = optionLabels(locale);
  let data: {
    result: Awaited<ReturnType<typeof listRequests>>;
    counts: Record<string, number>;
    operators: Awaited<ReturnType<typeof listOperators>>;
    settings: Awaited<ReturnType<typeof getAdminSettings>>;
  } | null = null;
  try {
    const [result, counts, operators, settings] = await Promise.all([
      listRequests(actor, params),
      countRequestTabs(actor, params),
      listOperators(actor),
      getAdminSettings(actor),
    ]);
    data = { result, counts, operators, settings };
  } catch {
    data = null;
  }

  // Tabs group statuses; switching tab keeps the other filters.
  const kept = {
    q: params.q,
    assignedTo: params.assignedTo,
    goal: params.goal,
    format: params.format,
    size: params.size === PAGE_SIZE ? undefined : params.size,
  };
  const exact = params.overdue ? "NEW" : params.status;
  const activeStage =
    params.stage ??
    STAGES.find((stage) =>
      (REQUEST_STAGES[stage] as readonly string[]).includes(exact ?? ""),
    );
  const filtered = Boolean(
    params.q || params.assignedTo || params.goal || params.format || exact,
  );
  const now = renderTime();
  const stageCount = (stage: RequestStage) =>
    REQUEST_STAGES[stage].reduce(
      (sum, status) => sum + (data?.counts[status] ?? 0),
      0,
    );

  return (
    <>
      <PageHeader
        title={shell.pages.requests.title}
        description={t.description}
        actions={<ExportButton kind="requests" />}
      />
      {!data ? (
        <ErrorNotice>{t.loadListError}</ErrorNotice>
      ) : (
        <>
          <ListTabs
            label={t.tabs}
            tabs={[
              {
                key: "all",
                label: t.views.all,
                count: data.counts.all ?? 0,
                href: hrefWith(PATH, kept),
                active: !activeStage,
              },
              ...STAGES.map((tab) => ({
                key: tab,
                label: t.views[tab],
                count: stageCount(tab),
                href: hrefWith(PATH, kept, { stage: tab }),
                active: activeStage === tab,
              })),
            ]}
          />
          <ListFrame
            toolbar={
              <ListToolbar
                searchLabel={records.list.search.label}
                placeholder={records.list.search.placeholder}
                clearKeys={["q", "status", "assignedTo", "goal", "format"]}
                selects={[
                  {
                    name: "status",
                    label: t.filter.status,
                    allLabel: t.filter.anyStatus,
                    options: learnerStatuses.map((value) => ({
                      value,
                      label: statusLabelSet(locale).learner[value],
                    })),
                  },
                  {
                    name: "assignedTo",
                    label: t.filter.assignee,
                    allLabel: t.filter.anyAssignee,
                    options: [
                      ...data.operators.map((o) => ({
                        value: o.email,
                        label: o.name,
                      })),
                      { value: UNASSIGNED, label: records.assignee.none },
                    ],
                  },
                  {
                    name: "goal",
                    label: t.filter.goal,
                    allLabel: t.filter.anyGoal,
                    options: toOptions(labels.goal),
                  },
                  {
                    name: "format",
                    label: t.filter.format,
                    allLabel: t.filter.anyFormat,
                    options: toOptions(labels.format),
                  },
                ]}
              />
            }
            notice={
              params.overdue && (
                <p className={list.notice}>
                  {t.overdueNotice(data.settings.responseHours)}
                  <Link href={hrefWith(PATH, kept, { stage: "new" })}>
                    {t.showAllNew}
                  </Link>
                </p>
              )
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
                    <ColumnHead icon={GoalIcon}>{t.columns.goal}</ColumnHead>
                    <ColumnHead icon={InfoIcon}>{t.columns.status}</ColumnHead>
                    <ColumnHead icon={TutorsIcon}>
                      {t.columns.assignee}
                    </ColumnHead>
                    <ColumnHead icon={ClockIcon} end>
                      {t.columns.received}
                    </ColumnHead>
                  </tr>
                </thead>
                <tbody>
                  {data.result.items.map((item) => {
                    const assignee = data.operators.find(
                      (o) => o.email === item.assignedTo,
                    );
                    return (
                      <tr key={String(item._id)}>
                        <td>
                          <PrimaryCell
                            icon={UserIcon}
                            href={`${PATH}/${String(item._id)}`}
                            title={item.fullName}
                            subtitle={item.referenceCode}
                          />
                        </td>
                        <td>
                          <SubjectTags
                            values={[item.goal]}
                            label={(goal) => labelOf(labels.goal, goal)}
                          />
                        </td>
                        <td>
                          <RequestStatus
                            status={item.status}
                            createdAt={item.createdAt}
                            contactedAt={item.contactedAt}
                            slaMs={responseSlaMs(data.settings)}
                            locale={locale}
                          />
                        </td>
                        <td>
                          {item.assignedTo ? (
                            <PersonChip icon={UserIcon} tone="green">
                              {assignee?.name ?? item.assignedTo}
                            </PersonChip>
                          ) : (
                            <Empty>{records.assignee.none}</Empty>
                          )}
                        </td>
                        <td className={list.end}>
                          <Ago
                            value={item.createdAt}
                            now={now}
                            locale={locale}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <ListEmpty
                title={
                  filtered || activeStage
                    ? t.empty.filteredTitle
                    : t.empty.title
                }
              >
                {filtered || activeStage ? t.empty.filteredBody : t.empty.body}
              </ListEmpty>
            )}
          </ListFrame>
        </>
      )}
    </>
  );
}
