/*
 * Charts for the admin overview, drawn with plain HTML, CSS and SVG so they
 * follow the admin theme with no chart library. Each mark is focusable or
 * labelled with its values, and each chart has a data table for screen
 * readers and for anyone who prefers numbers.
 */
import type { AdminLocale } from "@/features/admin/i18n/locale";

import { optionLabels } from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { labelOf } from "@/shared/lib/options";

import {
  axisMax,
  vietnamWeekday,
  type DemandRow,
  type FunnelStage,
  type ReplyBucket,
} from "../overview";
import styles from "./overview.module.css";

function DataTable({
  summary,
  caption,
  head,
  rows,
}: {
  summary: string;
  caption: string;
  head: string[];
  rows: (string | number)[][];
}) {
  return (
    <details className={styles.dataTable}>
      <summary>{summary}</summary>
      <div className={styles.dataScroll}>
        <table>
          <caption className={styles.srOnly}>{caption}</caption>
          <thead>
            <tr>
              {head.map((cell) => (
                <th key={cell} scope="col">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, ...cells]) => (
              <tr key={String(name)}>
                <th scope="row">{name}</th>
                {cells.map((cell, index) => (
                  <td key={index}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function Legend({ items }: { items: { label: string; className: string }[] }) {
  return (
    <ul className={styles.legend}>
      {items.map((item) => (
        <li key={item.label}>
          <span className={`${styles.swatch} ${item.className}`} />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/* --------------------------- reply chart --------------------------- */

export function ReplyChart({
  buckets,
  weekly,
  responseHours,
  locale,
}: {
  buckets: ReplyBucket[];
  /** One bar per week instead of per day. */
  weekly: boolean;
  responseHours: number;
  locale: AdminLocale;
}) {
  const messages = adminMessages[locale].overview;
  const t = messages.received;
  const segments = [
    {
      key: "onTime",
      label: t.onTime(responseHours),
      className: `${styles.onTime} ${styles.hatched}`,
    },
    { key: "late", label: t.late, className: styles.late! },
    { key: "notContacted", label: t.notContacted, className: styles.pending! },
  ] as const;
  const totals = buckets.map((b) => b.onTime + b.late + b.notContacted);
  const max = axisMax(Math.max(0, ...totals));
  // A week shows every weekday; longer periods about six dates, the last
  // one always among them.
  const every = buckets.length === 7 ? 1 : Math.ceil(buckets.length / 6);
  const name = (bucket: ReplyBucket) =>
    weekly ? `${t.week} ${bucket.label}` : bucket.label;
  const axisLabel = (bucket: ReplyBucket, index: number) => {
    if (buckets.length === 7)
      return `${t.weekdays[vietnamWeekday(bucket.start)]} ${Number(bucket.label.slice(0, 2))}`;
    return (buckets.length - 1 - index) % every ? "" : bucket.label;
  };

  return (
    <figure className={styles.figure}>
      <Legend items={[...segments]} />
      <div className={styles.columns}>
        <div className={styles.yAxis} aria-hidden="true">
          <span>{max}</span>
          <span>{max / 2}</span>
          <span>0</span>
        </div>
        <div
          className={styles.plot}
          role="list"
          aria-label={weekly ? t.byWeek : t.byDay}
        >
          {buckets.map((bucket, index) => {
            const total = totals[index]!;
            return (
              <div
                key={bucket.start}
                className={styles.column}
                role="listitem"
                tabIndex={0}
                aria-label={`${name(bucket)}: ${t.count(total)}. ${segments
                  .map((s) => `${s.label}: ${bucket[s.key]}`)
                  .join(", ")}`}
              >
                <div
                  className={styles.stack}
                  style={{ height: `${(total / max) * 100}%` }}
                >
                  {segments.map((segment) =>
                    bucket[segment.key] ? (
                      <span
                        key={segment.key}
                        className={segment.className}
                        style={{ flexGrow: bucket[segment.key] }}
                      />
                    ) : null,
                  )}
                </div>
                <span className={styles.tip} aria-hidden="true">
                  <strong>
                    {name(bucket)} · {t.count(total)}
                  </strong>
                  {segments.map((segment) => (
                    <span key={segment.key}>
                      <i className={`${styles.swatch} ${segment.className}`} />
                      {segment.label}: {bucket[segment.key]}
                    </span>
                  ))}
                </span>
                <span className={styles.xLabel} aria-hidden="true">
                  {axisLabel(bucket, index)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      {!totals.some(Boolean) && <p className={styles.chartEmpty}>{t.empty}</p>}
      <DataTable
        summary={messages.showData}
        caption={weekly ? t.byWeek : t.byDay}
        head={[weekly ? t.week : t.day, ...segments.map((s) => s.label)]}
        rows={buckets.map((b) => [b.label, b.onTime, b.late, b.notContacted])}
      />
    </figure>
  );
}

/* ----------------------------- funnel ----------------------------- */

const HATCH_ID = "admin-funnel-hatch";

/** One stage's area: its top edge slopes towards the next stage. */
function stagePath(share: number) {
  const top = 100 - share * 96;
  const end = top + Math.min(7, (100 - top) * 0.4);
  return `M0 ${top}C40 ${top} 50 ${end} 100 ${end}V100H0Z`;
}

export function FunnelChart({
  stages,
  locale,
}: {
  stages: FunnelStage[];
  locale: AdminLocale;
}) {
  const messages = adminMessages[locale].overview;
  const t = messages.funnel;
  const first = stages[0]?.count ?? 0;
  const rows = stages.map((stage) => {
    const share = first ? stage.count / first : 0;
    return {
      ...stage,
      share,
      label: t.stages[stage.key],
      percent: first ? `${Math.round(share * 100)}%` : "—",
    };
  });
  return (
    <figure className={styles.figure}>
      <svg className={styles.srOnly} aria-hidden="true">
        <pattern
          id={HATCH_ID}
          width="9"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-24)"
        >
          <rect width="9" height="1.3" fill="#fff" opacity=".28" />
        </pattern>
      </svg>
      <ol className={styles.funnel}>
        {rows.map((row) => (
          <li key={row.key}>
            <span className={styles.funnelLabel}>{row.label}</span>
            <strong>{row.count}</strong>
            <span className={styles.funnelShare}>{row.percent}</span>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {row.count ? (
                <>
                  <path
                    className={styles.funnelArea}
                    d={stagePath(row.share)}
                  />
                  <path d={stagePath(row.share)} fill={`url(#${HATCH_ID})`} />
                </>
              ) : (
                <path className={styles.funnelNone} d="M0 99H100V100H0Z" />
              )}
            </svg>
          </li>
        ))}
      </ol>
      <DataTable
        summary={messages.showData}
        caption={t.title}
        head={[t.stage, t.requests, t.share]}
        rows={rows.map((row) => [row.label, row.count, row.percent])}
      />
    </figure>
  );
}

/* ------------------------- demand vs tutors ------------------------- */

export function DemandChart({
  rows,
  locale,
}: {
  rows: DemandRow[];
  locale: AdminLocale;
}) {
  const messages = adminMessages[locale].overview;
  const t = messages.demand;
  const goals = optionLabels(locale).goal;
  const max = Math.max(1, ...rows.flatMap((r) => [r.requests, r.tutors]));
  // Goals with neither open requests nor tutors only add noise.
  const shown = rows.filter((row) => row.requests || row.tutors);
  return (
    <figure className={styles.figure}>
      <Legend
        items={[
          { label: t.requests, className: styles.onTime! },
          { label: t.tutors, className: styles.late! },
        ]}
      />
      {!shown.length && <p className={styles.queueEmpty}>{t.empty}</p>}
      <ul className={styles.demand}>
        {shown.map((row) => (
          <li key={row.goal}>
            <span className={styles.demandLabel}>
              {labelOf(goals, row.goal)}
              {row.requests > row.tutors && (
                <span className={styles.shortage}>{t.short}</span>
              )}
            </span>
            {(
              [
                [t.requests, row.requests, styles.onTime],
                [t.tutors, row.tutors, styles.late],
              ] as const
            ).map(([label, value, className]) => (
              <span key={label} className={styles.pairRow}>
                <span
                  className={`${styles.pairBar} ${className}`}
                  style={{ width: `${(value / max) * 85}%` }}
                />
                <span className={styles.srOnly}>{label}: </span>
                <span className={styles.pairValue}>{value}</span>
              </span>
            ))}
          </li>
        ))}
      </ul>
      <DataTable
        summary={messages.showData}
        caption={t.title}
        head={[t.goal, t.requests, t.tutors]}
        rows={rows.map((r) => [labelOf(goals, r.goal), r.requests, r.tutors])}
      />
    </figure>
  );
}
