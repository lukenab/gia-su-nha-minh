import type { AdminLocale } from "@/features/admin/i18n/locale";

import { requireAdminPage } from "@/features/admin-auth/server/guard";
import {
  AttentionQueue,
  type QueueTab,
} from "@/features/admin/components/attention-queue";
import { IntentLink } from "@/features/admin/components/intent-link";
import {
  DemandChart,
  FunnelChart,
  ReplyChart,
} from "@/features/admin/components/overview-charts";
import styles from "@/features/admin/components/overview.module.css";
import { ErrorNotice, PageHeader } from "@/features/admin/components/ui";
import {
  moneyText,
  optionLabels,
  slaText,
  statusLabelSet,
} from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { relativeTime } from "@/features/admin/i18n/relative-time";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { RANGES, type RangeKey } from "@/features/admin/overview";
import { overviewHref, overviewRange } from "@/features/admin/preferences";
import { getOverview, type Overview } from "@/features/admin/server/overview";
import { getDisplayPreferences } from "@/features/admin/server/preferences";
import { responseSlaMs } from "@/features/admin/settings";
import { labelOf } from "@/shared/lib/options";
import { responseSla, statusLabel } from "@/shared/lib/workflow";

export const dynamic = "force-dynamic";

function RangePicker({
  value,
  preferred,
  locale,
}: {
  value: RangeKey;
  /** The period chosen in settings. */
  preferred: RangeKey;
  locale: AdminLocale;
}) {
  const t = adminMessages[locale].overview.range;
  return (
    <nav className={styles.range} aria-label={t.label}>
      {(Object.keys(RANGES) as RangeKey[]).map((key) => (
        <IntentLink
          key={key}
          href={overviewHref(key, preferred)}
          aria-current={key === value ? "true" : undefined}
          scroll={false}
        >
          {t.days(RANGES[key])}
        </IntentLink>
      ))}
    </nav>
  );
}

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
  const t = adminMessages[locale].overview.kpi;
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

function Kpis({ data, locale }: { data: Overview; locale: AdminLocale }) {
  const t = adminMessages[locale].overview.kpi;
  const { kpis } = data;
  const rate = kpis.replies.current.rate;
  const previousRate = kpis.replies.previous.rate;
  return (
    <section className={styles.kpis} aria-label={t.label}>
      <IntentLink href="/admin/requests?stage=new" className={styles.kpi}>
        <span>{t.waiting}</span>
        <strong>{kpis.waiting}</strong>
        {kpis.overdue ? (
          <b className={styles.down}>{t.overdue(kpis.overdue)}</b>
        ) : (
          <span>{t.noneOverdue}</span>
        )}
      </IntentLink>
      <div className={styles.kpi}>
        <span>{t.onTime}</span>
        <strong>{rate === null ? "—" : `${Math.round(rate * 100)}%`}</strong>
        {rate === null ? (
          <span>{t.noContacts}</span>
        ) : (
          <Delta
            change={
              previousRate === null
                ? null
                : Math.round((rate - previousRate) * 100)
            }
            text={t.points}
            locale={locale}
          />
        )}
      </div>
      <IntentLink href="/admin/connections?confirmed=1" className={styles.kpi}>
        <span>{t.agreed}</span>
        <strong>{kpis.confirmed.current}</strong>
        <Delta
          change={kpis.confirmed.current - kpis.confirmed.previous}
          text={String}
          locale={locale}
        />
      </IntentLink>
      <IntentLink href="/admin/connections?payment=PAID" className={styles.kpi}>
        <span>{t.fees}</span>
        <strong>{moneyText(kpis.revenue.current, locale)}</strong>
        <Delta
          change={kpis.revenue.current - kpis.revenue.previous}
          text={(amount) => moneyText(amount, locale)!}
          locale={locale}
        />
      </IntentLink>
    </section>
  );
}

function queueTabs(data: Overview, locale: AdminLocale): QueueTab[] {
  const t = adminMessages[locale].overview.queue;
  const { contact, review, fees } = data.queues;
  const slaMs = responseSlaMs(data);
  const goals = optionLabels(locale).goal;
  return [
    {
      key: "contact",
      label: t.contact,
      total: contact.total,
      viewAll: "/admin/requests?stage=new",
      viewAllLabel: t.viewAll(contact.total),
      empty: t.contactEmpty,
      rows: contact.items.map((item) => {
        const sla = responseSla({ status: "NEW", createdAt: item.at, slaMs });
        return {
          id: item.id,
          href: item.href,
          name: item.name,
          meta: labelOf(goals, item.detail),
          badge: {
            text: slaText(sla, locale),
            tone: sla.kind === "overdue" ? "danger" : "attention",
          },
        };
      }),
    },
    {
      key: "review",
      label: t.review,
      total: review.total,
      viewAll: "/admin/tutors?stage=review",
      viewAllLabel: t.viewAll(review.total),
      empty: t.reviewEmpty,
      rows: review.items.map((item) => ({
        id: item.id,
        href: item.href,
        name: item.name,
        meta: t.submitted(relativeTime(item.at, locale)),
        badge: {
          text: statusLabel("tutor", item.detail, statusLabelSet(locale)),
          tone: "plain",
        },
      })),
    },
    {
      key: "fees",
      label: t.fees,
      total: fees.total,
      viewAll: "/admin/connections?payment=UNPAID",
      viewAllLabel: t.viewAll(fees.total),
      empty: t.feesEmpty,
      rows: fees.items.map((item) => ({
        id: item.id,
        href: item.href,
        name: t.pair(item.name, item.detail),
        meta: t.agreed(relativeTime(item.at, locale)),
        badge: { text: moneyText(data.feeAmount, locale)!, tone: "attention" },
      })),
    },
  ];
}

function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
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

export default async function AdminHomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireAdminPage();
  const locale = await getAdminLocale();
  const { overview: t, shell } = adminMessages[locale];
  const preferred = (await getDisplayPreferences()).range;
  const range = overviewRange((await searchParams).range, preferred);
  let data: Overview | null = null;
  try {
    data = await getOverview(actor, range);
  } catch {
    data = null;
  }

  return (
    <>
      <PageHeader
        title={shell.pages.overview.title}
        description={t.description}
        actions={
          <RangePicker value={range} preferred={preferred} locale={locale} />
        }
      />
      {!data ? (
        <ErrorNotice>{t.loadError}</ErrorNotice>
      ) : (
        <div className={styles.overview}>
          <Kpis data={data} locale={locale} />
          <div className={styles.grid}>
            <Panel title={t.queue.title} description={t.queue.description}>
              <AttentionQueue
                label={t.queue.title}
                tabs={queueTabs(data, locale)}
              />
            </Panel>
            <Panel title={t.demand.title} description={t.demand.description}>
              <DemandChart rows={data.demand} locale={locale} />
            </Panel>
            <Panel
              title={range === "90d" ? t.received.byWeek : t.received.byDay}
              description={t.received.description}
            >
              <ReplyChart
                buckets={data.replies}
                weekly={range === "90d"}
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
        </div>
      )}
    </>
  );
}
