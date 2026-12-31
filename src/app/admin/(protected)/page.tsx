import type { AdminLocale } from "@/features/admin/i18n/locale";

import { requireAdminPage } from "@/features/admin-auth/server/guard";
import {
  AttentionQueue,
  type QueueTab,
} from "@/features/admin/components/attention-queue";
import { ChevronRightIcon } from "@/features/admin/components/icons";
import { IntentLink } from "@/features/admin/components/intent-link";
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
import { getOverview, type Overview } from "@/features/admin/server/overview";
import { responseSlaMs } from "@/features/admin/settings";
import { warningText } from "@/features/classes/text";
import { labelOf } from "@/shared/lib/options";
import { responseSla, statusLabel } from "@/shared/lib/workflow";

export const dynamic = "force-dynamic";

function queueTabs(data: Overview, locale: AdminLocale): QueueTab[] {
  const { overview, classes: classText } = adminMessages[locale];
  const t = overview.queue;
  const { contact, review, fees, classes } = data.queues;
  const slaMs = responseSlaMs(data);
  const goals = optionLabels(locale).goal;
  // Inside a sentence here, and Vietnamese gives "Hôm qua" a capital.
  const ago = (at: string) =>
    relativeTime(at, locale).toLocaleLowerCase(locale);
  /** The note under a count, unless nothing is left. */
  const note = (total: number, text: () => string, urgent = false) =>
    total ? { text: text(), urgent } : { text: t.nothing };
  return [
    {
      key: "contact",
      title: t.contact.title,
      about: t.contact.about,
      total: contact.total,
      note: note(
        contact.total,
        () =>
          data.overdue
            ? t.contact.overdue(data.overdue, data.responseHours)
            : t.contact.onTime,
        data.overdue > 0,
      ),
      viewAll: "/admin/requests?stage=new",
      viewAllLabel: t.viewAll(contact.total),
      empty: t.contact.empty,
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
      title: t.review.title,
      about: t.review.about,
      total: review.total,
      note: note(review.total, () => t.review.oldest(ago(review.items[0]!.at))),
      viewAll: "/admin/tutors?stage=review",
      viewAllLabel: t.viewAll(review.total),
      empty: t.review.empty,
      rows: review.items.map((item) => ({
        id: item.id,
        href: item.href,
        name: item.name,
        meta: t.review.submitted(ago(item.at)),
        badge: {
          text: statusLabel("tutor", item.detail, statusLabelSet(locale)),
          tone: "plain",
        },
      })),
    },
    {
      key: "fees",
      title: t.fees.title,
      about: t.fees.about,
      total: fees.total,
      note: note(fees.total, () =>
        t.fees.sum(moneyText(fees.total * data.feeAmount, locale)!),
      ),
      viewAll: "/admin/connections?payment=UNPAID",
      viewAllLabel: t.viewAll(fees.total),
      empty: t.fees.empty,
      rows: fees.items.map((item) => ({
        id: item.id,
        href: item.href,
        name: t.fees.pair(item.name, item.detail),
        meta: t.fees.agreed(ago(item.at)),
        badge: { text: moneyText(data.feeAmount, locale)!, tone: "attention" },
      })),
    },
    {
      key: "classes",
      title: t.classes.title,
      about: t.classes.about,
      total: classes.total,
      note: note(classes.total, () => t.classes.open(classes.open)),
      viewAll: "/admin/classes",
      viewAllLabel: t.classes.viewAll,
      empty: t.classes.empty,
      rows: classes.items.map((item) => {
        const warning = item.warnings[0]!;
        return {
          id: item.id,
          href: `/admin/classes/${item.id}`,
          name: item.learnerName,
          meta: `${labelOf(goals, item.goal)} · ${item.tutorName}`,
          badge: {
            text: warningText(warning, classText),
            tone: warning.kind === "absentTwice" ? "danger" : "attention",
          },
        };
      }),
    },
  ];
}

/** Goals with more open requests than tutors taking learners. */
function Shortage({ data, locale }: { data: Overview; locale: AdminLocale }) {
  const { overview, reports } = adminMessages[locale];
  const t = overview.shortage;
  const goals = optionLabels(locale).goal;
  const short = data.demand
    .filter((row) => row.requests > row.tutors)
    .sort((a, b) => b.requests - b.tutors - (a.requests - a.tutors));
  return (
    <section className={styles.panel}>
      <header className={styles.panelHead}>
        <h2>{t.title}</h2>
        <p>{t.about}</p>
      </header>
      {short.length ? (
        <ul className={styles.queueList}>
          {short.map((row) => (
            <li key={row.goal} className={styles.plainRow}>
              <span className={styles.queueMain}>
                <strong>{labelOf(goals, row.goal)}</strong>
                <span>{t.row(row.requests, row.tutors)}</span>
              </span>
              <span className={styles.shortage}>
                {reports.demand.short(row.requests - row.tutors)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.queueEmpty}>{t.empty}</p>
      )}
      <IntentLink className={styles.queueMore} href="/admin/reports">
        {t.report}
        <ChevronRightIcon size={14} />
      </IntentLink>
    </section>
  );
}

export default async function AdminHomePage() {
  const actor = await requireAdminPage();
  const locale = await getAdminLocale();
  const { overview: t, shell } = adminMessages[locale];
  const data = await getOverview(actor).catch(() => null);
  const title = shell.pages.overview.title;
  if (!data)
    return (
      <>
        <PageHeader title={title} />
        <ErrorNotice>{t.loadError}</ErrorNotice>
      </>
    );
  const tabs = queueTabs(data, locale);
  return (
    <>
      <PageHeader
        title={title}
        description={t.description(
          tabs.reduce((sum, tab) => sum + tab.total, 0),
        )}
      />
      <AttentionQueue label={t.queue.label} tabs={tabs}>
        <Shortage data={data} locale={locale} />
      </AttentionQueue>
    </>
  );
}
