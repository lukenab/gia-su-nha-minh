import { cookies } from "next/headers";

import { requireAdminPage } from "@/features/admin-auth/server/guard";
import { ListPager } from "@/features/admin/components/list-controls";
import {
  REQUEST_VIEW,
  parseListPreferences,
} from "@/features/admin/components/list-preferences";
import { ListEmpty, renderTime } from "@/features/admin/components/list-view";
import {
  RequestList,
  type RequestRow,
} from "@/features/admin/components/request-list";
import { ErrorNotice } from "@/features/admin/components/ui";
import {
  moneyText,
  optionLabels,
  slaText,
  statusLabelSet,
} from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { relativeTime } from "@/features/admin/i18n/relative-time";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { labelOf } from "@/features/admin/labels";
import { listOperators } from "@/features/admin/server/operations";
import {
  countOverdueRequests,
  countRequestTabs,
  listRequests,
} from "@/features/admin/server/queries";
import { getAdminSettings } from "@/features/admin/server/settings";
import { responseSlaMs } from "@/features/admin/settings";
import {
  PAGE_SIZES,
  REQUEST_STAGES,
  UNASSIGNED,
  parseRequestListParams,
  type RequestStage,
} from "@/features/admin/validation";
import { formatDateTime } from "@/shared/lib/format";
import {
  learnerStatuses,
  normalizeStatus,
  responseSla,
  type ResponseSla,
} from "@/shared/lib/workflow";

export const dynamic = "force-dynamic";

const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));
const STAGES = Object.keys(REQUEST_STAGES) as RequestStage[];

const DEADLINE_TONES: Record<
  ResponseSla["kind"],
  RequestRow["deadline"]["tone"]
> = {
  waiting: "neutral",
  overdue: "danger",
  late: "warn",
  met: "plain",
  none: "plain",
};

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminPage();
  const params = parseRequestListParams(await searchParams);
  const locale = await getAdminLocale();
  const { requests: t, records } = adminMessages[locale];

  let data;
  try {
    const [result, counts, overdue, operators, settings] = await Promise.all([
      listRequests(actor, params),
      countRequestTabs(actor, params),
      countOverdueRequests(actor, params),
      listOperators(actor),
      getAdminSettings(actor),
    ]);
    data = { result, counts, overdue, operators, settings };
  } catch {
    return <ErrorNotice>{t.loadListError}</ErrorNotice>;
  }
  const { result, counts, operators } = data;

  const labels = optionLabels(locale);
  const statuses = statusLabelSet(locale).learner;
  const now = renderTime();
  const slaMs = responseSlaMs(data.settings);

  const stageCount = (stage: RequestStage) =>
    REQUEST_STAGES[stage].reduce((sum, key) => sum + (counts[key] ?? 0), 0);
  // An exact status belongs to one of the views, which stays selected.
  const view = params.overdue
    ? "overdue"
    : ((params.status
        ? STAGES.find((stage) =>
            (REQUEST_STAGES[stage] as readonly string[]).includes(
              params.status!,
            ),
          )
        : params.stage) ?? "");

  const rows = result.items.map((item): RequestRow => {
    const status = normalizeStatus("learner", item.status);
    const sla = responseSla({
      status,
      createdAt: item.createdAt,
      contactedAt: item.contactedAt,
      now,
      slaMs,
    });
    const assignedTo = item.assignedTo ?? "";
    return {
      id: String(item._id),
      name: item.fullName,
      code: item.referenceCode,
      goal: { key: item.goal, label: labelOf(labels.goal, item.goal) },
      level: labelOf(labels.level, item.currentLevel),
      status,
      deadline: {
        tone: DEADLINE_TONES[sla.kind],
        text: sla.kind === "none" ? "" : slaText(sla, locale),
      },
      slots: item.availabilitySlots?.length
        ? item.availabilitySlots
            .map((slot) => labelOf(labels.slot, slot))
            .join(", ")
        : "",
      budget: moneyText(item.budgetMax, locale) ?? "",
      assignedTo,
      assignee:
        operators.find((o) => o.email === assignedTo)?.name ?? assignedTo,
      received: {
        text: relativeTime(new Date(item.createdAt).toISOString(), locale, now),
        title: formatDateTime(item.createdAt),
      },
    };
  });

  const filtered = Boolean(
    params.q || params.assignedTo || params.goal || params.format || view,
  );
  return (
    <RequestList
      rows={rows}
      view={view}
      views={[
        { value: "", label: t.views.all, count: counts.all ?? 0 },
        { value: "new", label: t.views.new, count: stageCount("new") },
        { value: "overdue", label: t.views.overdue, count: data.overdue },
        { value: "active", label: t.views.active, count: stageCount("active") },
        {
          value: "learning",
          label: t.views.learning,
          count: stageCount("learning"),
        },
        { value: "closed", label: t.views.closed, count: stageCount("closed") },
      ]}
      filters={[
        {
          name: "status",
          label: t.filter.status,
          any: t.filter.anyStatus,
          options: learnerStatuses.map((value) => ({
            value,
            label: statuses[value],
          })),
        },
        {
          name: "assignedTo",
          label: t.filter.assignee,
          any: t.filter.anyAssignee,
          options: [
            ...operators.map((o) => ({ value: o.email, label: o.name })),
            { value: UNASSIGNED, label: records.assignee.none },
          ],
        },
        {
          name: "goal",
          label: t.filter.goal,
          any: t.filter.anyGoal,
          options: toOptions(labels.goal),
        },
        {
          name: "format",
          label: t.filter.format,
          any: t.filter.anyFormat,
          options: toOptions(labels.format),
        },
      ]}
      operators={operators}
      initialPreferences={parseListPreferences(
        REQUEST_VIEW,
        (await cookies()).get(REQUEST_VIEW.cookie)?.value,
      )}
      empty={
        <ListEmpty title={filtered ? t.empty.filteredTitle : t.empty.title}>
          {filtered ? t.empty.filteredBody : t.empty.body}
        </ListEmpty>
      }
      footer={
        <ListPager
          first={result.first}
          last={result.last}
          total={result.total}
          page={result.page}
          pages={result.pages}
          size={params.size}
          sizes={PAGE_SIZES}
          noun={[t.noun.one, t.noun.many]}
        />
      }
    />
  );
}
