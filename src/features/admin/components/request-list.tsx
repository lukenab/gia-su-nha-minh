"use client";

import { useRouter } from "next/navigation";
import { useState, type ComponentType, type ReactNode } from "react";

import { apiErrorText } from "@/features/admin/i18n/api-errors";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";

import { sendAdminJson } from "./api-client";
import { DropdownMenu } from "./dropdown-menu";
import {
  BudgetIcon,
  CalendarIcon,
  ClockIcon,
  GoalIcon,
  LevelIcon,
  TaskIcon,
  UserIcon,
  type IconProps,
} from "./icons";
import {
  REQUEST_VIEW,
  type ListPreferences,
  type RequestColumn,
} from "./list-preferences";
import {
  RecordList,
  dash,
  type ListFilter,
  type ListRow,
  type ListView,
} from "./record-list";
import styles from "./record-list.module.css";
import { Toast } from "./toast";
import { StatusBadge } from "./ui";

/** Plain values only: nothing of the stored record reaches the browser. */
export type RequestRow = ListRow & {
  goal: { key: string; label: string };
  level: string;
  status: string;
  deadline: { tone: "danger" | "warn" | "neutral" | "plain"; text: string };
  slots: string;
  budget: string;
  /** Email of the assignee as stored; empty when nobody handles it. */
  assignedTo: string;
  assignee: string;
  received: { text: string; title: string };
};

const COLUMN_ICONS: Record<RequestColumn, ComponentType<IconProps>> = {
  goal: GoalIcon,
  level: LevelIcon,
  status: TaskIcon,
  deadline: ClockIcon,
  slots: CalendarIcon,
  budget: BudgetIcon,
  assignee: UserIcon,
  received: CalendarIcon,
};

export function RequestList({
  operators,
  ...list
}: {
  rows: RequestRow[];
  view: string;
  views: ListView[];
  filters: ListFilter[];
  operators: { email: string; name: string }[];
  initialPreferences: ListPreferences<RequestColumn>;
  footer: ReactNode;
  empty: ReactNode;
}) {
  const locale = useAdminLocale();
  const { requests: t, records: shared } = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  async function assign(
    email: string,
    selected: RequestRow[],
    clear: () => void,
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    const result = await sendAdminJson(
      "/api/admin/requests/assignment",
      "PATCH",
      {
        email,
        items: selected.map(({ id, assignedTo }) => ({
          id,
          expected: assignedTo,
        })),
      },
    );
    setBusy(false);
    if (!result.ok) {
      setError(apiErrorText(result, locale));
      return;
    }
    const updated = Number(result.data.updated);
    const skipped = Number(result.data.skipped);
    const name = operators.find((o) => o.email === email)?.name ?? email;
    const parts = [
      updated > 0 &&
        (email
          ? t.select.assigned(updated, name)
          : t.select.unassigned(updated)),
      skipped > 0 && t.select.skipped(skipped),
    ].filter(Boolean);
    clear();
    setToast(parts.join(" ") || t.select.unchanged);
    router.refresh();
  }

  function cell(row: RequestRow, column: RequestColumn) {
    switch (column) {
      case "goal":
        return (
          <span className={styles.tag} data-goal={row.goal.key}>
            {row.goal.label}
          </span>
        );
      case "status":
        return (
          <StatusBadge kind="learner" status={row.status} locale={locale} />
        );
      case "deadline":
        return row.deadline.tone === "plain" ? (
          row.deadline.text || dash
        ) : (
          <span className={styles.tag} data-tone={row.deadline.tone}>
            {row.deadline.text}
          </span>
        );
      case "assignee":
        return (
          row.assignee || (
            <span className={styles.muted}>{shared.assignee.none}</span>
          )
        );
      case "received":
        return <span title={row.received.title}>{row.received.text}</span>;
      default:
        return row[column] || dash;
    }
  }

  return (
    <>
      <RecordList
        {...list}
        kind="requests"
        viewChanges={(value) => ({
          overdue: value === "overdue" ? "1" : null,
          stage: value === "overdue" ? null : value || null,
        })}
        nameLabel={t.columns.learner}
        columns={REQUEST_VIEW.columns.map((key) => ({
          key,
          label: t.columns[key],
          icon: COLUMN_ICONS[key],
        }))}
        cell={cell}
        cookie={REQUEST_VIEW.cookie}
        selectAllLabel={t.select.all}
        busy={busy}
        error={error}
        bulkActions={(selected, clear) => (
          <DropdownMenu
            label={t.select.assign}
            triggerLabel={t.select.assign}
            triggerClassName={styles.button ?? ""}
            align="start"
            trigger={
              <>
                <UserIcon size={17} />
                {t.select.assign}
              </>
            }
            groups={[
              operators.map((o) => ({
                label: o.name,
                onSelect: () => void assign(o.email, selected, clear),
              })),
              [
                {
                  label: t.select.unassign,
                  onSelect: () => void assign("", selected, clear),
                },
              ],
            ].filter((group) => group.length)}
          />
        )}
      />
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </>
  );
}
