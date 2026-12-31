import type { ReactNode } from "react";

import type { AdminLocale } from "@/features/admin/i18n/locale";

import { requireAdminPage } from "@/features/admin-auth/server/guard";
import {
  IntentLink,
  LinkPending,
} from "@/features/admin/components/intent-link";
import {
  DemandTable,
  FunnelChart,
  ReplyChart,
} from "@/features/admin/components/overview-charts";
import styles from "@/features/admin/components/overview.module.css";
import { ErrorNotice, PageHeader } from "@/features/admin/components/ui";
import { moneyText, optionLabels } from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { RANGES, type RangeKey } from "@/features/admin/overview";
import {
  REPORT_VIEWS,
  reportHref,
  reportRange,
  reportView,
} from "@/features/admin/preferences";
import { getDisplayPreferences } from "@/features/admin/server/preferences";
import {
  getClassReport,
  getMatchingReport,
  type ClassReport,
  type MatchingReport,
} from "@/features/admin/server/reports";
import { LessonTag } from "@/features/classes/components/tags";
import { labelOf } from "@/shared/lib/options";

export const dynamic = "force-dynamic";

/** Change against the previous period; every figure here is better higher. */
function Delta({
  change,
  text,
  locale,
}: {
  change: number | null;
  text: (amount: number) => string;
  locale: AdminLocale;
}) {
  const t = adminMessages[locale].reports.kpi;
  if (change === null) return <span>{t.noEarlier}</span>;
  if (change === 0) return <span>{t.noChange}</span>;
  return (
    <span>
      <b className={change > 0 ? styles.up : styles.down}>
        {change > 0 ? "+" : "−"}
        {text(Math.abs(change))}
      </b>{" "}
      {t.versus}
    </span>
  );
}

function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.panel}>
      <header className={styles.panelHead}>
        <h2>{title}</h2>
        <p>{description}</p>
      </header>
      {children}
    </section>
  );
}

function Figure({
  label,
  value,
  children,
}: {
  label: string;
  value: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.kpi}>
      <span>{label}</span>
      <strong>{value}</strong>
      {children}
    </div>
  );
}

function Matching({
  data,
  range,
  locale,
}: {
  data: MatchingReport;
  range: RangeKey;
  locale: AdminLocale;
}) {
  const t = adminMessages[locale].reports;
  const { replies, confirmed, revenue } = data.kpis;
  const { rate } = replies.current;
  const earlier = replies.previous.rate;
  const weekly = range === "90d";
  return (
    <div className={styles.overview}>
      <section
        className={`${styles.kpis} ${styles.three}`}
        aria-label={t.kpi.label}
      >
        <Figure
          label={t.kpi.onTime}
          value={rate === null ? "—" : `${Math.round(rate * 100)}%`}
        >
          {rate === null ? (
            <span>{t.kpi.noContacts}</span>
          ) : (
            <Delta
              change={
                earlier === null ? null : Math.round((rate - earlier) * 100)
              }
              text={t.kpi.points}
              locale={locale}
            />
          )}
        </Figure>
        <Figure label={t.kpi.agreed} value={confirmed.current}>
          <Delta
            change={confirmed.current - confirmed.previous}
            text={String}
            locale={locale}
          />
        </Figure>
        <Figure label={t.kpi.fees} value={moneyText(revenue.current, locale)}>
          <Delta
            change={revenue.current - revenue.previous}
            text={(amount) => moneyText(amount, locale)!}
            locale={locale}
          />
        </Figure>
      </section>
      <div className={styles.grid}>
        <Panel
          title={weekly ? t.received.byWeek : t.received.byDay}
          description={t.received.description}
        >
          <ReplyChart
            buckets={data.replies}
            weekly={weekly}
            responseHours={data.responseHours}
            locale={locale}
          />
        </Panel>
        <Panel
          title={t.funnel.title}
          description={t.funnel.description(RANGES[range])}
        >
          <FunnelChart stages={data.funnel} locale={locale} />
        </Panel>
      </div>
      <Panel title={t.demand.title} description={t.demand.description}>
        <DemandTable rows={data.demand} locale={locale} />
      </Panel>
    </div>
  );
}

function Classes({
  data,
  range,
  locale,
}: {
  data: ClassReport;
  range: RangeKey;
  locale: AdminLocale;
}) {
  const { reports, classes: classText } = adminMessages[locale];
  const t = reports.classes;
  const goals = optionLabels(locale).goal;
  return (
    <div className={styles.overview}>
      <section
        className={`${styles.kpis} ${styles.three}`}
        aria-label={reports.kpi.label}
      >
        <Figure label={t.open} value={data.open}>
          <span>{t.openNote}</span>
        </Figure>
        <Figure label={t.held} value={data.held}>
          <span>{t.heldNote}</span>
        </Figure>
        <Figure
          label={t.rate}
          value={data.rate === null ? "—" : `${data.rate}%`}
        >
          <span>{t.rateNote}</span>
        </Figure>
      </section>
      <div className={styles.grid}>
        <Panel
          title={t.byClass}
          description={t.byClassAbout(data.lowest.length, data.classes)}
        >
          {data.lowest.length ? (
            <ul className={styles.rates}>
              {data.lowest.map((item) => (
                <li key={item.id}>
                  <IntentLink
                    href={`/admin/classes/${item.id}`}
                    className={styles.rate}
                  >
                    <span className={styles.rateHead}>
                      <strong>{item.learnerName}</strong>
                      <span>{t.share(item.rate, item.held)}</span>
                    </span>
                    <small>
                      {labelOf(goals, item.goal)} · {item.tutorName}
                    </small>
                    <span className={styles.track} aria-hidden="true">
                      <span style={{ width: `${item.rate}%` }} />
                    </span>
                  </IntentLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.queueEmpty}>{t.empty}</p>
          )}
        </Panel>
        <Panel
          title={t.results}
          description={t.resultsAbout(data.held, RANGES[range])}
        >
          <ul className={styles.queueList}>
            {(["present", "late", "excused", "absent"] as const).map(
              (status) => (
                <li key={status} className={styles.resultRow}>
                  <LessonTag status={status} t={classText} />
                  <strong>{data.counts[status]}</strong>
                </li>
              ),
            )}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminPage();
  const locale = await getAdminLocale();
  const { reports: t, shell } = adminMessages[locale];
  const preferred = (await getDisplayPreferences()).range;
  const query = await searchParams;
  const range = reportRange(query.range, preferred);
  const view = reportView(query.view);
  const content = await (
    view === "classes"
      ? getClassReport(actor, range).then((data) => (
          <Classes data={data} range={range} locale={locale} />
        ))
      : getMatchingReport(actor, range).then((data) => (
          <Matching data={data} range={range} locale={locale} />
        ))
  ).catch(() => <ErrorNotice>{t.loadError}</ErrorNotice>);

  return (
    <div className={styles.report}>
      <PageHeader
        title={shell.pages.reports.title}
        description={t.description[view](RANGES[range])}
        actions={
          <nav className={styles.range} aria-label={t.range.label}>
            {(Object.keys(RANGES) as RangeKey[]).map((key) => (
              <IntentLink
                key={key}
                href={reportHref(view, key, preferred)}
                aria-current={key === range ? "true" : undefined}
                scroll={false}
              >
                {t.range.days(RANGES[key])}
                <LinkPending />
              </IntentLink>
            ))}
          </nav>
        }
      />
      <nav className={styles.views} aria-label={t.views.label}>
        {REPORT_VIEWS.map((key) => (
          <IntentLink
            key={key}
            href={reportHref(key, range, preferred)}
            aria-current={key === view ? "true" : undefined}
            scroll={false}
          >
            {t.views[key]}
            <LinkPending />
          </IntentLink>
        ))}
      </nav>
      {content}
    </div>
  );
}
