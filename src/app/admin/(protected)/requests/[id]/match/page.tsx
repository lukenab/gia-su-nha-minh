import { CircleCheck, CircleHelp, CircleMinus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { requireAdminPage } from "@/features/admin-auth/server/guard";
import {
  ConnectForm,
  MatchFilters,
} from "@/features/admin/components/connect-form";
import {
  Panel,
  detailStyles as detail,
} from "@/features/admin/components/detail-view";
import { ListPager } from "@/features/admin/components/list-controls";
import { ListEmpty } from "@/features/admin/components/list-view";
import {
  CardIcon,
  Facts,
  PersonIcon,
  RecordCard,
} from "@/features/admin/components/record-card";
import rec from "@/features/admin/components/tutor-profile.module.css";
import { ErrorNotice } from "@/features/admin/components/ui";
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
  findTutorCandidates,
  getRequest,
} from "@/features/admin/server/queries";
import { CONNECTABLE_REQUEST_STATUSES } from "@/features/admin/server/service";
import { parseMatchParams } from "@/features/admin/validation";
import { normalizeStatus, statusLabel } from "@/shared/lib/workflow";

export const dynamic = "force-dynamic";

const CHECK = {
  match: { icon: CircleCheck, className: detail.fitMatch },
  mismatch: { icon: CircleMinus, className: detail.fitMismatch },
  unknown: { icon: CircleHelp, className: detail.fitUnknown },
} as const;

export default async function MatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminPage();
  const { id } = await params;
  const locale = await getAdminLocale();
  const { requests } = adminMessages[locale];
  const t = requests.match;
  const labels = optionLabels(locale);
  const statuses = statusLabelSet(locale);
  const options = parseMatchParams(await searchParams);

  let request: Awaited<ReturnType<typeof getRequest>>;
  let result: Awaited<ReturnType<typeof findTutorCandidates>> | null = null;
  try {
    request = await getRequest(actor, id);
    if (request) result = await findTutorCandidates(actor, request, options);
  } catch {
    return <ErrorNotice>{requests.loadError}</ErrorNotice>;
  }
  if (!request || !result) notFound();

  const status = normalizeStatus("learner", request.status);
  const canConnect = CONNECTABLE_REQUEST_STATUSES.includes(status);
  const all = options.showAll;
  return (
    <>
      <RecordCard
        back={{ href: `/admin/requests/${id}`, label: request.fullName }}
        icon={<CardIcon tone="learner" />}
        title={t.title}
        headline={
          <>
            {t.forLearner} {request.fullName} ·{" "}
            {statusLabel("learner", status, statuses)}
          </>
        }
        actions={
          <Link className={detail.action} href={`/admin/requests/${id}`}>
            {t.back}
          </Link>
        }
      />
      {!canConnect && (
        <p className={detail.suggestion}>
          {t.blocked(statusLabel("learner", status, statuses))}
        </p>
      )}
      <div className={rec.columns}>
        <section className={rec.pick}>
          <h2>{all ? t.foundAll(result.total) : t.found(result.total)}</h2>
          <p>{all ? t.rulesAll : t.rules}</p>
          <Suspense fallback={null}>
            <MatchFilters />
          </Suspense>
          {result.items.length ? (
            <ul className={rec.candidates}>
              {result.items.map((tutor) => {
                const checks = compareTutor(
                  {
                    goal: request.goal,
                    currentLevel: request.currentLevel,
                    format: request.format,
                    budgetMax: request.budgetMax,
                    availabilitySlots: request.availabilitySlots,
                  },
                  tutor,
                  locale,
                );
                const existing = result.existing.get(String(tutor._id));
                return (
                  <li key={String(tutor._id)}>
                    <PersonIcon tone="tutor" />
                    <div className={rec.candidate}>
                      <h3>{tutor.fullName}</h3>
                      <p>
                        {labelOf(labels.experience, tutor.experience)} ·{" "}
                        {tutor.expectedFee != null
                          ? t.perLesson(
                              moneyText(tutor.expectedFee, locale) ?? "",
                            )
                          : t.negotiable}
                      </p>
                      <ul className={detail.fits} aria-label={t.criteria}>
                        {checks.map((check) => {
                          const state = CHECK[check.state];
                          const Icon = state.icon;
                          return (
                            <li
                              key={check.key}
                              className={state.className}
                              title={check.detail}
                            >
                              <Icon size={14} aria-hidden="true" />
                              {check.label}
                              <span className={detail.srOnly}>
                                : {t.states[check.state]}. {check.detail}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                    <div className={rec.candidateActions}>
                      <Link
                        className={detail.action}
                        href={`/admin/tutors/${String(tutor._id)}`}
                        target="_blank"
                      >
                        {t.openProfile}
                        <span className={detail.srOnly}>
                          {" "}
                          {tutor.fullName} {t.newTab}
                        </span>
                      </Link>
                      {existing ? (
                        <Link
                          className={detail.action}
                          href={`/admin/connections/${String(existing._id)}`}
                        >
                          {t.openConnection(
                            statusLabel(
                              "connection",
                              existing.status,
                              statuses,
                            ),
                          )}
                        </Link>
                      ) : canConnect ? (
                        <ConnectForm
                          requestId={id}
                          tutorId={String(tutor._id)}
                          tutorName={tutor.fullName}
                        />
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ListEmpty
              title={result.eligibleTotal ? t.emptyFilteredTitle : t.emptyTitle}
            >
              {result.eligibleTotal ? t.emptyFilteredBody : t.emptyBody}
            </ListEmpty>
          )}
          <ListPager
            first={result.first}
            last={result.last}
            total={result.total}
            page={result.page}
            pages={result.pages}
            noun={[t.noun.one, t.noun.many]}
          />
        </section>
        <aside
          className={`${rec.aside} ${rec.needsFirst}`}
          aria-label={t.needs}
        >
          <Panel title={t.needs}>
            <Facts
              items={[
                {
                  label: requests.detail.needs.goal,
                  value: labelOf(labels.goal, request.goal),
                },
                {
                  label: requests.detail.needs.level,
                  value: labelOf(labels.level, request.currentLevel),
                },
                {
                  label: requests.detail.needs.format,
                  value: labelOf(labels.format, request.format),
                },
                {
                  label: requests.detail.needs.budget,
                  value:
                    request.budgetMax != null
                      ? t.budget(moneyText(request.budgetMax, locale) ?? "")
                      : t.noBudget,
                },
                {
                  label: requests.detail.needs.schedule,
                  value: request.availabilitySlots?.length
                    ? request.availabilitySlots
                        .map((v) => labelOf(labels.slot, v))
                        .join(", ")
                    : request.availability,
                },
                ...(request.location
                  ? [
                      {
                        label: requests.detail.needs.area,
                        value: request.location,
                      },
                    ]
                  : []),
              ]}
            />
          </Panel>
        </aside>
      </div>
    </>
  );
}
