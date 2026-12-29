"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ComponentType,
  type FormEvent,
  type ReactNode,
} from "react";

import { apiErrorText } from "@/features/admin/i18n/api-errors";
import { useAdminLocale, useT } from "@/features/admin/i18n/client";

import { sendAdminJson } from "./api-client";
import { DropdownMenu } from "./dropdown-menu";
import {
  AlertIcon,
  BudgetIcon,
  CalendarIcon,
  ClockIcon,
  CloseIcon,
  DownloadIcon,
  FilterIcon,
  GoalIcon,
  LevelIcon,
  SearchIcon,
  SortIcon,
  TaskIcon,
  UserIcon,
  ViewIcon,
  type IconProps,
} from "./icons";
import { Popover } from "./popover";
import styles from "./request-list.module.css";
import {
  REQUEST_COLUMNS,
  saveRequestListPreferences,
  type RequestColumn,
  type RequestListPreferences,
} from "./request-preferences";
import { Toast } from "./toast";
import { StatusBadge } from "./ui";

/** Plain values only: nothing of the stored record reaches the browser. */
export type RequestRow = {
  id: string;
  name: string;
  code: string;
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

export type Option = { value: string; label: string };
export type RequestFilterName = "status" | "assignedTo" | "goal" | "format";

const FILTER_NAMES: RequestFilterName[] = [
  "status",
  "assignedTo",
  "goal",
  "format",
];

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

const dash = <span className={styles.muted}>—</span>;

export function RequestList({
  rows,
  view,
  views,
  filters,
  operators,
  initialPreferences,
  footer,
  empty,
}: {
  rows: RequestRow[];
  view: string;
  views: { value: string; label: string; count: number }[];
  filters: Record<RequestFilterName, Option[]>;
  operators: { email: string; name: string }[];
  initialPreferences: RequestListPreferences;
  footer: ReactNode;
  empty: ReactNode;
}) {
  const locale = useAdminLocale();
  const { requests: t, records: shared } = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [preferences, setPreferences] = useState(initialPreferences);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Only rows on screen count: paging or filtering drops the others.
  const selected = rows.filter((row) => picked.has(row.id));
  const query = params.get("q") ?? "";
  const oldest = params.get("sort") === "oldest";
  const columns = REQUEST_COLUMNS.filter((column) =>
    preferences.columns.includes(column),
  );

  /** The current address with some parameters changed, back on page one. */
  function hrefWith(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page");
    const text = next.toString();
    return text ? `${pathname}?${text}` : pathname;
  }
  function go(changes: Record<string, string | null>) {
    setPicked(new Set());
    startTransition(() => router.push(hrefWith(changes), { scroll: false }));
  }

  function changeView(value: string) {
    go({
      status: null,
      overdue: value === "overdue" ? "1" : null,
      stage: value === "overdue" ? null : value || null,
    });
  }
  function changeFilter(name: RequestFilterName, value: string | null) {
    // An exact status replaces the view, which groups several of them.
    go({
      [name]: value,
      ...(name === "status" && value ? { stage: null, overdue: null } : {}),
    });
  }
  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("q");
    go({ q: typeof value === "string" ? value.trim() : null });
  }

  function savePreferences(next: RequestListPreferences) {
    setPreferences(next);
    saveRequestListPreferences(next);
  }
  function toggleColumn(column: RequestColumn) {
    savePreferences({
      ...preferences,
      columns: REQUEST_COLUMNS.filter((name) =>
        name === column
          ? !preferences.columns.includes(name)
          : preferences.columns.includes(name),
      ),
    });
  }

  function toggleRow(id: string) {
    const next = new Set(selected.map((row) => row.id));
    if (!next.delete(id)) next.add(id);
    setPicked(next);
  }

  async function assign(email: string) {
    if (busy || !selected.length) return;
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
    setPicked(new Set());
    setToast(parts.join(" ") || t.select.unchanged);
    startTransition(() => router.refresh());
  }

  const chips = FILTER_NAMES.flatMap((name) => {
    const value = params.get(name);
    const option = filters[name].find((item) => item.value === value);
    return option ? [{ name, label: option.label }] : [];
  });
  const filterTexts: Record<RequestFilterName, [string, string]> = {
    status: [t.filter.status, t.filter.anyStatus],
    assignedTo: [t.filter.assignee, t.filter.anyAssignee],
    goal: [t.filter.goal, t.filter.anyGoal],
    format: [t.filter.format, t.filter.anyFormat],
  };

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
    <div className={styles.page} data-pending={pending || undefined}>
      <div className={styles.bar}>
        <select
          className={styles.view}
          aria-label={t.views.label}
          value={view}
          onChange={(event) => changeView(event.target.value)}
        >
          {views.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label} ({item.count})
            </option>
          ))}
        </select>
        <div className={styles.display}>
          <Popover
            label={t.display.title}
            triggerClassName={styles.button}
            className={styles.panel}
            trigger={
              <>
                <ViewIcon size={17} />
                {t.display.title}
              </>
            }
          >
            <fieldset className={styles.density}>
              <legend>{t.display.density}</legend>
              {[false, true].map((compact) => (
                <label key={String(compact)}>
                  <input
                    type="radio"
                    name="density"
                    checked={preferences.compact === compact}
                    onChange={() =>
                      savePreferences({ ...preferences, compact })
                    }
                  />
                  {compact ? t.display.compact : t.display.standard}
                </label>
              ))}
            </fieldset>
            <fieldset className={styles.columns}>
              <legend>{t.display.columns}</legend>
              {REQUEST_COLUMNS.map((column) => (
                <label key={column}>
                  <input
                    type="checkbox"
                    checked={preferences.columns.includes(column)}
                    onChange={() => toggleColumn(column)}
                  />
                  {t.columns[column]}
                </label>
              ))}
            </fieldset>
          </Popover>
        </div>
        <form role="search" className={styles.search} onSubmit={submitSearch}>
          <SearchIcon size={17} />
          <input
            key={query}
            type="search"
            name="q"
            defaultValue={query}
            maxLength={60}
            aria-label={t.search.label}
            placeholder={t.search.placeholder}
          />
        </form>
      </div>

      <div className={styles.bar}>
        {selected.length ? (
          <>
            <strong className={styles.count} role="status">
              {t.select.count(selected.length)}
            </strong>
            <DropdownMenu
              label={t.select.assign}
              triggerLabel={t.select.assign}
              triggerClassName={styles.button}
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
                  onSelect: () => void assign(o.email),
                })),
                [{ label: t.select.unassign, onSelect: () => void assign("") }],
              ].filter((group) => group.length)}
            />
            <a
              className={styles.button}
              href={`/api/admin/export/requests?${new URLSearchParams({
                ids: selected.map((row) => row.id).join(","),
                ...(oldest && { sort: "oldest" }),
              })}`}
            >
              <DownloadIcon size={17} />
              {t.exportCsv}
            </a>
            <button
              type="button"
              className={styles.button}
              onClick={() => setPicked(new Set())}
            >
              <CloseIcon size={17} />
              {t.select.clear}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={styles.button}
              onClick={() => go({ sort: oldest ? null : "oldest" })}
            >
              <SortIcon size={17} />
              {oldest ? t.sort.oldest : t.sort.newest}
            </button>
            <Popover
              label={t.filter.title}
              triggerClassName={styles.button}
              className={styles.panel}
              trigger={
                <>
                  <FilterIcon size={17} />
                  {t.filter.title}
                </>
              }
            >
              {FILTER_NAMES.map((name) => (
                <label key={name} className={styles.field}>
                  {filterTexts[name][0]}
                  <select
                    value={params.get(name) ?? ""}
                    onChange={(event) =>
                      changeFilter(name, event.target.value || null)
                    }
                  >
                    <option value="">{filterTexts[name][1]}</option>
                    {filters[name].map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </Popover>
            {chips.map((chip) => (
              <button
                key={chip.name}
                type="button"
                className={styles.chip}
                aria-label={t.filter.remove(chip.label)}
                onClick={() => changeFilter(chip.name, null)}
              >
                {chip.label}
                <CloseIcon size={14} />
              </button>
            ))}
            {(chips.length > 0 || query) && (
              <Link
                className={styles.clear}
                href={hrefWith({
                  q: null,
                  ...Object.fromEntries(
                    FILTER_NAMES.map((name) => [name, null]),
                  ),
                })}
                scroll={false}
              >
                {t.filter.clear}
              </Link>
            )}
            <a
              className={`${styles.button} ${styles.end}`}
              href={`/api/admin/export/requests?${params}`}
            >
              <DownloadIcon size={17} />
              {t.exportCsv}
            </a>
          </>
        )}
      </div>
      {error && (
        <p className={styles.error} role="alert">
          <AlertIcon size={17} />
          {error}
        </p>
      )}

      {rows.length ? (
        <div className={styles.scroll}>
          <table
            className={styles.table}
            data-compact={preferences.compact || undefined}
          >
            <thead>
              <tr>
                <th scope="col" className={styles.pick}>
                  <PickAll
                    label={t.select.all}
                    count={selected.length}
                    total={rows.length}
                    onChange={(all) =>
                      setPicked(new Set(all ? rows.map((row) => row.id) : []))
                    }
                  />
                </th>
                <th scope="col">
                  <UserIcon size={16} />
                  {t.columns.learner}
                </th>
                {columns.map((column) => {
                  const Icon = COLUMN_ICONS[column];
                  return (
                    <th scope="col" key={column}>
                      <Icon size={16} />
                      {t.columns[column]}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} data-picked={picked.has(row.id) || undefined}>
                  <td className={styles.pick}>
                    <label>
                      <input
                        type="checkbox"
                        checked={picked.has(row.id)}
                        aria-label={t.select.row(row.name)}
                        disabled={busy}
                        onChange={() => toggleRow(row.id)}
                      />
                    </label>
                  </td>
                  <td className={styles.name}>
                    <Link href={`${pathname}/${row.id}`}>{row.name}</Link>
                    <small>{row.code}</small>
                  </td>
                  {columns.map((column) => (
                    <td key={column} data-column={column}>
                      {cell(row, column)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        empty
      )}
      {footer}
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </div>
  );
}

/** Header checkbox: empty, all, or a dash when only some rows are picked. */
function PickAll({
  label,
  count,
  total,
  onChange,
}: {
  label: string;
  count: number;
  total: number;
  onChange: (all: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = count > 0 && count < total;
  }, [count, total]);
  return (
    <label>
      <input
        ref={ref}
        type="checkbox"
        aria-label={label}
        checked={count === total}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}
