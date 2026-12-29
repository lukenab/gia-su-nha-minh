import {
  CircleCheck,
  CircleHelp,
  CircleMinus,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { requireAdminPage } from "@/features/admin-auth/server/guard";
import {
  ConnectForm,
  MatchFilters,
} from "@/features/admin/components/connect-form";
import {
  DetailHeader,
  detailStyles as detail,
} from "@/features/admin/components/detail-view";
import { ListPager } from "@/features/admin/components/list-controls";
import {
  ListEmpty,
  listStyles as list,
} from "@/features/admin/components/list-view";
import { ErrorNotice, StatusBadge } from "@/features/admin/components/ui";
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
  const needs = [
    labelOf(labels.goal, request.goal),
    labelOf(labels.level, request.currentLevel),
    labelOf(labels.format, request.format),
    request.availabilitySlots?.length
      ? request.availabilitySlots
          .map((slot) => labelOf(labels.slot, slot))
          .join(", ")
      : request.availability,
    request.budgetMax != null
      ? t.budget(moneyText(request.budgetMax, locale)!)
      : t.noBudget,
    request.location,
  ].filter(Boolean);

  return (
    <>
      <DetailHeader
        back={{ href: `/admin/requests/${id}`, label: request.fullName }}
        title={t.title}
        code={request.referenceCode}
        meta={<StatusBadge kind="learner" status={status} locale={locale} />}
      />

      <section className={detail.needs} aria-label={t.needs}>
        <span className={detail.needsLabel}>{t.needs}</span>
        <ul>
          {needs.map((need) => (
            <li key={need}>{need}</li>
          ))}
        </ul>
      </section>

      {!canConnect && (
        <p className={detail.suggestion}>
          {t.blocked(statusLabel("learner", status, statuses))}{" "}
          <Link href={`/admin/requests/${id}`}>{t.back}</Link>
        </p>
      )}

      <section className={list.frame}>
        <div className={detail.matchBar}>
          <Suspense fallback={null}>
            <MatchFilters />
          </Suspense>
          <p className={detail.matchCount} aria-live="polite">
            {t.count(result.total, result.eligibleTotal)}
          </p>
        </div>
        <p className={detail.matchNote}>{t.rules}</p>
        {result.items.length ? (
          <ul className={detail.candidates}>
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
                <li key={String(tutor._id)} className={detail.candidate}>
                  <div className={detail.candidateMain}>
                    <Link
                      className={detail.candidateName}
                      href={`/admin/tutors/${String(tutor._id)}`}
                      target="_blank"
                    >
                      {tutor.fullName}
                      <ExternalLink size={13} aria-hidden="true" />
                      <span className={detail.srOnly}>{t.newTab}</span>
                    </Link>
                    <p className={detail.candidateMeta}>
                      {tutor.referenceCode} ·{" "}
                      {labelOf(labels.experience, tutor.experience)} ·{" "}
                      {tutor.teachingAreas
                        .map((area) => labelOf(labels.teachingArea, area))
                        .join(", ")}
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
                  <div className={detail.candidateAction}>
                    {existing ? (
                      <Link
                        className={detail.action}
                        href={`/admin/connections/${String(existing._id)}`}
                      >
                        {t.openConnection(
                          statusLabel("connection", existing.status, statuses),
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
          size={10}
          sizes={[10]}
          noun={[t.noun.one, t.noun.many]}
        />
      </section>
    </>
  );
}
