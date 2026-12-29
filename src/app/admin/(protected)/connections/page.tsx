import { cookies } from "next/headers";

import { requireAdminPage } from "@/features/admin-auth/server/guard";
import {
  ConnectionList,
  type ConnectionRow,
} from "@/features/admin/components/connection-list";
import { ListPager } from "@/features/admin/components/list-controls";
import {
  CONNECTION_VIEW,
  parseListPreferences,
} from "@/features/admin/components/list-preferences";
import { ListEmpty, renderTime } from "@/features/admin/components/list-view";
import { ErrorNotice } from "@/features/admin/components/ui";
import {
  moneyText,
  optionLabels,
  statusLabelSet,
} from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { relativeTime } from "@/features/admin/i18n/relative-time";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { labelOf } from "@/features/admin/labels";
import {
  countConnectionTabs,
  listConnections,
} from "@/features/admin/server/queries";
import {
  CONNECTION_STAGES,
  PAGE_SIZES,
  PAYMENT_STATUSES,
  parseConnectionListParams,
  type ConnectionStage,
} from "@/features/admin/validation";
import { formatDateTime } from "@/shared/lib/format";
import { connectionStatuses, normalizeStatus } from "@/shared/lib/workflow";

export const dynamic = "force-dynamic";

const STAGES = Object.keys(CONNECTION_STAGES) as ConnectionStage[];

export default async function ConnectionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminPage();
  const params = parseConnectionListParams(await searchParams);
  const locale = await getAdminLocale();
  const t = adminMessages[locale].connections;

  let data;
  try {
    const [result, counts] = await Promise.all([
      listConnections(actor, params),
      countConnectionTabs(actor, params),
    ]);
    data = { result, counts };
  } catch {
    return <ErrorNotice>{t.loadListError}</ErrorNotice>;
  }
  const { result, counts } = data;

  const labels = optionLabels(locale);
  const statuses = statusLabelSet(locale).connection;
  const now = renderTime();
  const time = (value: Date | string) => ({
    text: relativeTime(new Date(value).toISOString(), locale, now),
    title: formatDateTime(value),
  });

  // An exact status selects the view made of that status, if there is one.
  const view =
    (params.status
      ? STAGES.find(
          (stage) =>
            "status" in CONNECTION_STAGES[stage] &&
            CONNECTION_STAGES[stage].status === params.status,
        )
      : params.stage) ?? "";

  const rows = result.items.map((item): ConnectionRow => ({
    id: String(item._id),
    name: item.learnerName,
    code: item.requestCode,
    label: t.pair(item.learnerName, item.tutorName),
    tutor: { name: item.tutorName, code: item.tutorCode },
    goal: item.goal
      ? { key: item.goal, label: labelOf(labels.goal, item.goal) }
      : null,
    status: normalizeStatus("connection", item.status),
    agreed:
      Number(Boolean(item.learnerConfirmedAt)) +
      Number(Boolean(item.tutorConfirmedAt)),
    payment:
      PAYMENT_STATUSES.find((value) => value === item.paymentStatus) ??
      "NOT_DUE",
    fee: moneyText(item.feeAmount, locale) ?? "",
    updated: time(item.statusUpdatedAt),
    updatedBy: item.statusUpdatedBy,
    recorded: time(item.createdAt),
  }));

  const filtered = Boolean(
    params.q || params.status || params.payment || params.confirmed || view,
  );
  return (
    <ConnectionList
      rows={rows}
      view={view}
      views={[
        { value: "", label: t.views.all, count: counts.all },
        ...STAGES.map((stage) => ({
          value: stage,
          label: t.views[stage],
          count: counts[stage],
        })),
      ]}
      filters={[
        {
          name: "status",
          label: t.filter.status,
          any: t.filter.anyStatus,
          options: connectionStatuses.map((value) => ({
            value,
            label: statuses[value],
          })),
        },
        {
          name: "payment",
          label: t.filter.payment,
          any: t.filter.anyPayment,
          options: PAYMENT_STATUSES.map((value) => ({
            value,
            label: t.payment[value],
          })),
        },
        {
          name: "confirmed",
          label: t.filter.confirmed,
          any: t.filter.anyConfirmed,
          options: [{ value: "1", label: t.filter.bothConfirmed }],
        },
      ]}
      initialPreferences={parseListPreferences(
        CONNECTION_VIEW,
        (await cookies()).get(CONNECTION_VIEW.cookie)?.value,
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
