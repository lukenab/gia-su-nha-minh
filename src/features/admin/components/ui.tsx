import type { ReactNode } from "react";

import { FileSearch, TriangleAlert } from "lucide-react";
import Link from "next/link";

import type { AccountState } from "@/features/accounts/manage";
import type { AdminLocale } from "@/features/admin/i18n/locale";
import type { Paged } from "@/features/admin/types";

import { slaText, statusLabelSet } from "@/features/admin/i18n/format";
import {
  normalizeStatus,
  responseSla,
  statusLabel,
  type ResponseSla,
  type WorkflowKind,
} from "@/shared/lib/workflow";

import styles from "./admin.module.css";

type StatusStep = "new" | "progress" | "done" | "stopped";

const steps: Record<WorkflowKind, Record<string, StatusStep>> = {
  learner: {
    NEW: "new",
    CONTACTED: "progress",
    SEARCHING: "progress",
    INTRODUCED: "progress",
    STARTED: "done",
    CLOSED: "stopped",
  },
  tutor: {
    NEW: "new",
    REVIEWING: "progress",
    ELIGIBLE: "done",
    INELIGIBLE: "stopped",
  },
  connection: {
    REVIEWING: "new",
    INTRODUCED: "progress",
    CONFIRMED: "done",
    STARTED: "done",
    DECLINED: "stopped",
  },
};

const stepClass: Record<StatusStep, string> = {
  new: "statusNew",
  progress: "statusProgress",
  done: "statusDone",
  stopped: "statusStopped",
};

/** Quarter, half, tick or cross, so the step does not rely on colour. */
function StatusIcon({ step }: { step: StatusStep }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 20 20"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={styles[stepClass[step]]}
      aria-hidden="true"
      focusable="false"
    >
      {step === "new" || step === "progress" ? (
        <>
          <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="2" />
          <path
            d={
              step === "new"
                ? "M10 5a5 5 0 0 1 5 5h-5z"
                : "M10 5a5 5 0 0 1 0 10z"
            }
            fill="currentColor"
          />
        </>
      ) : (
        <>
          <circle cx="10" cy="10" r="9" fill="currentColor" />
          <path
            d={
              step === "done"
                ? "M6.4 10.3l2.4 2.4 4.8-5"
                : "M7.2 7.2l5.6 5.6M12.8 7.2l-5.6 5.6"
            }
            stroke="var(--surface)"
            strokeWidth="1.9"
          />
        </>
      )}
    </svg>
  );
}

export function StatusBadge({
  kind,
  status,
  locale = "en",
}: {
  kind: WorkflowKind;
  status: unknown;
  locale?: AdminLocale;
}) {
  const value = normalizeStatus(kind, status);
  return (
    <span className={styles.status}>
      <StatusIcon step={steps[kind][value] ?? "stopped"} />
      {statusLabel(kind, value, statusLabelSet(locale))}
    </span>
  );
}

const accountSteps: Record<AccountState, StatusStep> = {
  needs: "new",
  waiting: "progress",
  active: "done",
  suspended: "stopped",
};

/** State of a learner or tutor account, with what it is waiting for. */
export function AccountBadge({
  state,
  hint,
  late = false,
  children,
}: {
  state: AccountState;
  hint?: string;
  late?: boolean;
  children: ReactNode;
}) {
  return (
    <span className={styles.statusCell}>
      <span className={styles.status}>
        <StatusIcon step={accountSteps[state]} />
        {children}
      </span>
      {hint && (
        <span className={`${styles.slaText} ${late ? styles.slaOverdue : ""}`}>
          {hint}
        </span>
      )}
    </span>
  );
}

/** The contact deadline: a red pill only while a request is overdue. */
export function SlaBadge({
  sla,
  locale = "en",
}: {
  sla: ResponseSla;
  locale?: AdminLocale;
}) {
  const tone =
    sla.kind === "overdue"
      ? "toneDanger"
      : sla.kind === "waiting"
        ? "toneWarn"
        : sla.kind === "met"
          ? "toneGood"
          : sla.kind === "late"
            ? "toneWarn"
            : "toneMuted";
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      {slaText(sla, locale)}
    </span>
  );
}

/**
 * A request's status in one cell. The contact deadline only matters while
 * the request is still New, so it is shown then and nowhere else.
 */
export function RequestStatus({
  status,
  createdAt,
  contactedAt,
  slaMs,
  locale = "en",
}: {
  status: unknown;
  createdAt: Date | string;
  contactedAt?: Date | string | null;
  slaMs: number;
  locale?: AdminLocale;
}) {
  const value = normalizeStatus("learner", status);
  if (value !== "NEW")
    return <StatusBadge kind="learner" status={value} locale={locale} />;
  const sla = responseSla({ status: value, createdAt, contactedAt, slaMs });
  return (
    <span className={styles.statusCell}>
      <StatusBadge kind="learner" status={value} locale={locale} />
      {sla.kind === "overdue" ? (
        <span className={`${styles.slaText} ${styles.slaOverdue}`}>
          {slaText(sla, locale)}
        </span>
      ) : sla.kind === "waiting" ? (
        <span className={styles.slaText}>{slaText(sla, locale)}</span>
      ) : null}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className={styles.pageHeader}>
      <div>
        {back && (
          <Link className={styles.link} href={back.href}>
            ← {back.label}
          </Link>
        )}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className={styles.headerActions}>{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  description,
  action,
  children,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={styles.card}>
      {(title || action) && (
        <div className={styles.cardHead}>
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={styles.empty}>
      <FileSearch aria-hidden="true" />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && <div className={styles.emptyActions}>{action}</div>}
    </div>
  );
}

export function ErrorNotice({ children }: { children: ReactNode }) {
  return (
    <div className={`${styles.notice} ${styles.noticeDanger}`} role="alert">
      <span style={{ display: "inline-flex", gap: 10, alignItems: "center" }}>
        <TriangleAlert size={20} aria-hidden="true" />
        {children}
      </span>
    </div>
  );
}

export function DefList({
  items,
}: {
  items: { label: string; value: ReactNode }[];
}) {
  return (
    <dl className={styles.dl}>
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function hrefWith(
  path: string,
  params: Record<string, string | number | boolean | undefined | null>,
  overrides: Record<string, string | number | undefined | null> = {},
) {
  const query = new URLSearchParams();
  const merged = { ...params, ...overrides };
  for (const [key, value] of Object.entries(merged)) {
    if (
      value === undefined ||
      value === null ||
      value === "" ||
      value === false
    )
      continue;
    query.set(key, value === true ? "1" : String(value));
  }
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}

export function Pagination<T>({
  result,
  path,
  params,
  noun,
}: {
  result: Paged<T>;
  path: string;
  params: Record<string, string | number | boolean | undefined | null>;
  noun: string;
}) {
  if (!result.total) return null;
  const prev = result.page > 1;
  const next = result.page < result.pages;
  return (
    <nav className={styles.pager} aria-label="Pagination">
      <p>
        Showing {result.first}–{result.last} of {result.total} {noun}
      </p>
      <div className={styles.pagerButtons}>
        {prev ? (
          <Link
            className={`${styles.button} ${styles.buttonQuiet}`}
            href={hrefWith(path, params, { page: result.page - 1 })}
            rel="prev"
          >
            ← Previous
          </Link>
        ) : (
          <span
            className={`${styles.button} ${styles.buttonQuiet}`}
            aria-disabled="true"
            style={{ opacity: 0.5 }}
          >
            ← Previous
          </span>
        )}
        <span className={styles.pagerLabel}>
          Page {result.page}/{result.pages}
        </span>
        {next ? (
          <Link
            className={`${styles.button} ${styles.buttonQuiet}`}
            href={hrefWith(path, params, { page: result.page + 1 })}
            rel="next"
          >
            Next →
          </Link>
        ) : (
          <span
            className={`${styles.button} ${styles.buttonQuiet}`}
            aria-disabled="true"
            style={{ opacity: 0.5 }}
          >
            Next →
          </span>
        )}
      </div>
    </nav>
  );
}

export { styles as adminStyles };
