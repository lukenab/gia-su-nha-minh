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

import { useT } from "@/features/admin/i18n/client";

import {
  AlertIcon,
  CloseIcon,
  DownloadIcon,
  FilterIcon,
  SearchIcon,
  SortIcon,
  UserIcon,
  ViewIcon,
  type IconProps,
} from "./icons";
import { saveListPreferences, type ListPreferences } from "./list-preferences";
import { Popover } from "./popover";
import styles from "./record-list.module.css";

export type Option = { value: string; label: string };
export type ListView = Option & { count: number };
/** One drop-down of the filter panel; `name` is its address parameter. */
export type ListFilter = {
  name: string;
  label: string;
  any: string;
  options: Option[];
};
export type ListColumn<Column extends string> = {
  key: Column;
  label: string;
  icon: ComponentType<IconProps>;
};
export type ListRow = {
  id: string;
  name: string;
  code: string;
  /** Names the row's checkbox when several rows can share `name`. */
  label?: string;
};

export const dash = <span className={styles.muted}>—</span>;

type Changes = Record<string, string | null>;

/**
 * The list pages share this: views, display settings, search, sort, filters,
 * row selection and CSV. Each page brings its columns and cells, and what can
 * be done with several rows at once. Rows hold plain values only.
 */
export function RecordList<Row extends ListRow, Column extends string>({
  kind,
  rows,
  view,
  views,
  viewChanges = (stage) => ({ stage: stage || null }),
  filters,
  nameLabel,
  columns,
  cell,
  cookie,
  initialPreferences,
  selectAllLabel,
  bulkActions,
  busy = false,
  error,
  footer,
  empty,
}: {
  /** Name of the list in its CSV address. */
  kind: "requests" | "tutors" | "connections";
  rows: Row[];
  view: string;
  views: ListView[];
  /** Address parameters of a view; "" is the view with everything. */
  viewChanges?: (view: string) => Changes;
  filters: ListFilter[];
  nameLabel: string;
  columns: ListColumn<Column>[];
  cell: (row: Row, column: Column) => ReactNode;
  cookie: string;
  initialPreferences: ListPreferences<Column>;
  selectAllLabel: string;
  /** Extra buttons while rows are selected; `clear` drops the selection. */
  bulkActions?: (selected: Row[], clear: () => void) => ReactNode;
  busy?: boolean;
  error?: string;
  footer: ReactNode;
  empty: ReactNode;
}) {
  const t = useT().records.list;
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [preferences, setPreferences] = useState(initialPreferences);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());

  // Only rows on screen count: paging or filtering drops the others.
  const selected = rows.filter((row) => picked.has(row.id));
  const query = params.get("q") ?? "";
  const oldest = params.get("sort") === "oldest";
  const shown = columns.filter(({ key }) => preferences.columns.includes(key));
  const exportHref = `/api/admin/export/${kind}?`;

  /** The current address with some parameters changed, back on page one. */
  function hrefWith(changes: Changes) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page");
    const text = next.toString();
    return text ? `${pathname}?${text}` : pathname;
  }
  function go(changes: Changes) {
    setPicked(new Set());
    startTransition(() => router.push(hrefWith(changes), { scroll: false }));
  }

  /** A view groups statuses, so a view and an exact status exclude each other. */
  const noView: Changes = { stage: null, overdue: null };
  function changeView(value: string) {
    go({ ...noView, status: null, ...viewChanges(value) });
  }
  function changeFilter(name: string, value: string | null) {
    go({ [name]: value, ...(name === "status" && value ? noView : {}) });
  }
  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("q");
    go({ q: typeof value === "string" ? value.trim() : null });
  }

  function savePreferences(next: ListPreferences<Column>) {
    setPreferences(next);
    saveListPreferences(cookie, next);
  }
  function toggleColumn(column: Column) {
    const { columns: current } = preferences;
    savePreferences({
      ...preferences,
      columns: current.includes(column)
        ? current.filter((name) => name !== column)
        : [...current, column],
    });
  }

  function toggleRow(id: string) {
    const next = new Set(selected.map((row) => row.id));
    if (!next.delete(id)) next.add(id);
    setPicked(next);
  }

  const clearSelection = () => setPicked(new Set());

  const chips = filters.flatMap(({ name, options }) => {
    const value = params.get(name);
    const option = options.find((item) => item.value === value);
    return option ? [{ name, label: option.label }] : [];
  });

  return (
    <div className={styles.page} data-pending={pending || undefined}>
      <div className={styles.bar}>
        <select
          className={styles.view}
          aria-label={t.view}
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
              {columns.map(({ key, label }) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={preferences.columns.includes(key)}
                    onChange={() => toggleColumn(key)}
                  />
                  {label}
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
              {t.selected(selected.length)}
            </strong>
            {bulkActions?.(selected, clearSelection)}
            <a
              className={styles.button}
              href={`${exportHref}${new URLSearchParams({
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
              onClick={clearSelection}
            >
              <CloseIcon size={17} />
              {t.clearSelection}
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
              {filters.map(({ name, label, any, options }) => (
                <label key={name} className={styles.field}>
                  {label}
                  <select
                    value={params.get(name) ?? ""}
                    onChange={(event) =>
                      changeFilter(name, event.target.value || null)
                    }
                  >
                    <option value="">{any}</option>
                    {options.map((option) => (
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
                    filters.map(({ name }) => [name, null]),
                  ),
                })}
                scroll={false}
              >
                {t.filter.clear}
              </Link>
            )}
            <a
              className={`${styles.button} ${styles.end}`}
              href={`${exportHref}${params}`}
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
                    label={selectAllLabel}
                    count={selected.length}
                    total={rows.length}
                    onChange={(all) =>
                      setPicked(new Set(all ? rows.map((row) => row.id) : []))
                    }
                  />
                </th>
                <th scope="col">
                  <UserIcon size={16} />
                  {nameLabel}
                </th>
                {shown.map(({ key, label, icon: Icon }) => (
                  <th scope="col" key={key}>
                    <Icon size={16} />
                    {label}
                  </th>
                ))}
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
                        aria-label={t.selectRow(row.label ?? row.name)}
                        disabled={busy}
                        onChange={() => toggleRow(row.id)}
                      />
                    </label>
                  </td>
                  <td className={styles.name}>
                    <Link href={`${pathname}/${row.id}`}>{row.name}</Link>
                    <small>{row.code}</small>
                  </td>
                  {shown.map(({ key }) => (
                    <td key={key} data-column={key}>
                      {cell(row, key)}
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
      <div className={styles.footer}>{footer}</div>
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
