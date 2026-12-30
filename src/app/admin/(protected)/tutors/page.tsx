import { requireAdminPage } from "@/features/admin-auth/server/guard";
import {
  ClockIcon,
  ExperienceIcon,
  FormatIcon,
  GoalIcon,
  InfoIcon,
  TutorsIcon,
} from "@/features/admin/components/icons";
import {
  ListPager,
  ListToolbar,
} from "@/features/admin/components/list-controls";
import {
  Ago,
  ColumnHead,
  ListEmpty,
  ListFrame,
  ListTabs,
  PrimaryCell,
  SubjectTags,
  listStyles as list,
  renderTime,
} from "@/features/admin/components/list-view";
import {
  ErrorNotice,
  PageHeader,
  StatusBadge,
  adminStyles,
  hrefWith,
} from "@/features/admin/components/ui";
import { optionLabels, statusLabelSet } from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { labelOf, tutorFormatLabels } from "@/features/admin/labels";
import { getDisplayPreferences } from "@/features/admin/server/preferences";
import { countTutorTabs, listTutors } from "@/features/admin/server/queries";
import { missingReviews, reviewChecks } from "@/features/admin/server/service";
import {
  TUTOR_STAGES,
  parseTutorListParams,
  type TutorStage,
} from "@/features/admin/validation";
import { normalizeStatus, tutorStatuses } from "@/shared/lib/workflow";

export const dynamic = "force-dynamic";

const PATH = "/admin/tutors";
const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

const STAGES = Object.keys(TUTOR_STAGES) as TutorStage[];

export default async function TutorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminPage();
  const { rows } = await getDisplayPreferences();
  const params = parseTutorListParams(await searchParams, rows);
  const locale = await getAdminLocale();
  const { tutors: t, records, shell } = adminMessages[locale];
  const labels = optionLabels(locale);
  let data: {
    result: Awaited<ReturnType<typeof listTutors>>;
    counts: Record<string, number>;
  } | null = null;
  try {
    const [result, counts] = await Promise.all([
      listTutors(actor, params),
      countTutorTabs(actor, params),
    ]);
    data = { result, counts };
  } catch {
    data = null;
  }

  const kept = {
    q: params.q,
    accepting: params.accepting,
    area: params.area,
    format: params.format,
  };
  const activeStage =
    params.stage ??
    STAGES.find((stage) =>
      (TUTOR_STAGES[stage] as readonly string[]).includes(params.status ?? ""),
    );
  const filtered = Boolean(
    params.q ||
    params.accepting ||
    params.area ||
    params.format ||
    params.status,
  );
  const now = renderTime();
  const stageCount = (stage: TutorStage) =>
    TUTOR_STAGES[stage].reduce(
      (sum, status) => sum + (data?.counts[status] ?? 0),
      0,
    );

  return (
    <>
      <PageHeader
        title={shell.pages.tutors.title}
        description={t.description}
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
                filters={[
                  {
                    // The tabs cover status; links may still pass one.
                    chipOnly: true,
                    name: "status",
                    label: t.filter.status,
                    allLabel: t.filter.anyStatus,
                    options: tutorStatuses.map((value) => ({
                      value,
                      label: statusLabelSet(locale).tutor[value],
                    })),
                  },
                  {
                    name: "accepting",
                    label: t.filter.accepting,
                    allLabel: t.filter.anyAccepting,
                    options: [
                      { value: "yes", label: t.accepting.yes },
                      { value: "no", label: t.filter.notAccepting },
                    ],
                  },
                  {
                    name: "area",
                    label: t.filter.area,
                    allLabel: t.filter.anyArea,
                    options: toOptions(labels.teachingArea),
                  },
                  {
                    name: "format",
                    label: t.filter.format,
                    allLabel: t.filter.anyFormat,
                    // Tutors never pick "undecided".
                    options: Object.keys(tutorFormatLabels).map((value) => ({
                      value,
                      label: labelOf(labels.format, value),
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
                    <ColumnHead icon={TutorsIcon}>{t.columns.tutor}</ColumnHead>
                    <ColumnHead icon={GoalIcon}>{t.columns.areas}</ColumnHead>
                    <ColumnHead icon={FormatIcon}>
                      {t.columns.format}
                    </ColumnHead>
                    <ColumnHead icon={ExperienceIcon} wideOnly>
                      {t.columns.experience}
                    </ColumnHead>
                    <ColumnHead icon={InfoIcon}>{t.columns.status}</ColumnHead>
                    <ColumnHead icon={ClockIcon} end>
                      {t.columns.submitted}
                    </ColumnHead>
                  </tr>
                </thead>
                <tbody>
                  {data.result.items.map((item) => {
                    const status = normalizeStatus("tutor", item.status);
                    // What matters next: availability, or review progress.
                    const detail =
                      status === "ELIGIBLE"
                        ? t.availabilityNote[
                            item.acceptingStudents === true
                              ? "yes"
                              : item.acceptingStudents === false
                                ? "no"
                                : "unknown"
                          ]
                        : status === "REVIEWING"
                          ? t.reviewed(
                              reviewChecks.length -
                                missingReviews(item.reviews).length,
                            )
                          : null;
                    return (
                      <tr key={String(item._id)}>
                        <td>
                          <PrimaryCell
                            icon={TutorsIcon}
                            href={`${PATH}/${String(item._id)}`}
                            title={item.fullName}
                          />
                        </td>
                        <td>
                          <SubjectTags
                            values={item.teachingAreas}
                            label={(area) => labelOf(labels.teachingArea, area)}
                          />
                        </td>
                        <td>{labelOf(t.formats, item.format)}</td>
                        <td className={list.wideOnly}>
                          {labelOf(labels.experience, item.experience)}
                        </td>
                        <td>
                          <span className={adminStyles.statusCell}>
                            <StatusBadge
                              kind="tutor"
                              status={status}
                              locale={locale}
                            />
                            {detail && (
                              <span className={adminStyles.slaText}>
                                {detail}
                              </span>
                            )}
                          </span>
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
