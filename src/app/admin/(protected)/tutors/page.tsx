import { cookies } from "next/headers";

import { requireAdminPage } from "@/features/admin-auth/server/guard";
import { ListPager } from "@/features/admin/components/list-controls";
import {
  TUTOR_VIEW,
  parseListPreferences,
} from "@/features/admin/components/list-preferences";
import { ListEmpty, renderTime } from "@/features/admin/components/list-view";
import {
  TutorList,
  type TutorRow,
} from "@/features/admin/components/tutor-list";
import { ErrorNotice } from "@/features/admin/components/ui";
import {
  moneyText,
  optionLabels,
  statusLabelSet,
} from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { relativeTime } from "@/features/admin/i18n/relative-time";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { labelOf, tutorFormatLabels } from "@/features/admin/labels";
import {
  countReadyTutors,
  countTutorTabs,
  listTutors,
} from "@/features/admin/server/queries";
import { missingReviews, reviewChecks } from "@/features/admin/server/service";
import {
  PAGE_SIZES,
  TUTOR_STAGES,
  parseTutorListParams,
  type TutorStage,
} from "@/features/admin/validation";
import { formatDateTime } from "@/shared/lib/format";
import { normalizeStatus, tutorStatuses } from "@/shared/lib/workflow";

export const dynamic = "force-dynamic";

const STAGES = Object.keys(TUTOR_STAGES) as TutorStage[];

export default async function TutorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminPage();
  const params = parseTutorListParams(await searchParams);
  const locale = await getAdminLocale();
  const t = adminMessages[locale].tutors;

  let data;
  try {
    const [result, counts, ready] = await Promise.all([
      listTutors(actor, params),
      countTutorTabs(actor, params),
      countReadyTutors(actor, params),
    ]);
    data = { result, counts, ready };
  } catch {
    return <ErrorNotice>{t.loadListError}</ErrorNotice>;
  }
  const { result, counts } = data;

  const labels = optionLabels(locale);
  const statuses = statusLabelSet(locale).tutor;
  const now = renderTime();

  const stageView = (stage: TutorStage) => ({
    value: stage,
    label: t.views[stage],
    count: TUTOR_STAGES[stage].reduce(
      (sum, key) => sum + (counts[key] ?? 0),
      0,
    ),
  });
  // An exact status belongs to one of the views, which stays selected.
  const view =
    (params.status
      ? STAGES.find((stage) =>
          (TUTOR_STAGES[stage] as readonly string[]).includes(params.status!),
        )
      : params.stage) ?? "";

  const rows = result.items.map((item): TutorRow => ({
    id: String(item._id),
    name: item.fullName,
    code: item.referenceCode,
    areas: item.teachingAreas.map((key) => ({
      key,
      label: labelOf(labels.teachingArea, key),
    })),
    status: normalizeStatus("tutor", item.status),
    reviewed: reviewChecks.length - missingReviews(item.reviews).length,
    accepting:
      typeof item.acceptingStudents === "boolean"
        ? item.acceptingStudents
        : null,
    fee: moneyText(item.expectedFee, locale) ?? t.negotiable,
    format: labelOf(labels.format, item.format),
    experience: labelOf(labels.experience, item.experience),
    slots: item.availabilitySlots
      .map((slot) => labelOf(labels.slot, slot))
      .join(", "),
    submitted: {
      text: relativeTime(new Date(item.createdAt).toISOString(), locale, now),
      title: formatDateTime(item.createdAt),
    },
  }));

  const filtered = Boolean(
    params.q || params.accepting || params.area || params.format || view,
  );
  return (
    <TutorList
      rows={rows}
      view={view}
      views={[
        { value: "", label: t.views.all, count: counts.all ?? 0 },
        stageView("review"),
        { value: "ready", label: t.views.ready, count: data.ready },
        stageView("approved"),
        stageView("rejected"),
      ]}
      filters={[
        {
          name: "status",
          label: t.filter.status,
          any: t.filter.anyStatus,
          options: tutorStatuses.map((value) => ({
            value,
            label: statuses[value],
          })),
        },
        {
          name: "accepting",
          label: t.filter.accepting,
          any: t.filter.anyAccepting,
          options: [
            { value: "yes", label: t.accepting.yes },
            { value: "no", label: t.filter.notAccepting },
          ],
        },
        {
          name: "area",
          label: t.filter.area,
          any: t.filter.anyArea,
          options: Object.entries(labels.teachingArea).map(
            ([value, label]) => ({ value, label }),
          ),
        },
        {
          name: "format",
          label: t.filter.format,
          any: t.filter.anyFormat,
          // Tutors never pick "undecided".
          options: Object.keys(tutorFormatLabels).map((value) => ({
            value,
            label: labelOf(labels.format, value),
          })),
        },
      ]}
      initialPreferences={parseListPreferences(
        TUTOR_VIEW,
        (await cookies()).get(TUTOR_VIEW.cookie)?.value,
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
