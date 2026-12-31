/*
 * Display choices kept in this browser. They are cookies, so the server
 * already renders the page the way it was chosen; the public site never reads
 * them.
 */
import { DEFAULT_RANGE, parseRange, type RangeKey } from "./overview.ts";

export const TABLE_DENSITIES = ["standard", "compact"] as const;
export type TableDensity = (typeof TABLE_DENSITIES)[number];

export const DENSITY_COOKIE = "gsnm-admin-density";
export const RANGE_COOKIE = "gsnm-admin-range";
export const ROWS_COOKIE = "gsnm-admin-rows";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * Value for `document.cookie`; `secure` must be false on plain http. Only the
 * language needs a wider `path`, for the sign-in pages outside /admin.
 */
export function adminCookie(
  name: string,
  value: string,
  secure: boolean,
  path = "/admin",
) {
  return [
    `${name}=${value}`,
    `Path=${path}`,
    `Max-Age=${ONE_YEAR_SECONDS}`,
    "SameSite=Lax",
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}

export function parseTableDensity(
  value: string | null | undefined,
): TableDensity {
  return (
    TABLE_DENSITIES.find((density) => density === value) ?? TABLE_DENSITIES[0]
  );
}

/** Rows of a list page; the browser picks one from the height of its window. */
export const ROW_COUNTS = [10, 15, 20] as const;
export type RowCount = (typeof ROW_COUNTS)[number];

/** Null when it is not one of the choices. */
export function parseRowCount(
  value: string | null | undefined,
): RowCount | null {
  return ROW_COUNTS.find((count) => String(count) === value) ?? null;
}

/** 15 rows need about 1150px of window height, 20 rows about 1450px. */
export function rowsForHeight(height: number): RowCount {
  return height >= 1450 ? 20 : height >= 1150 ? 15 : 10;
}

export const REPORT_VIEWS = ["matching", "classes"] as const;
export type ReportView = (typeof REPORT_VIEWS)[number];

/** The report in the address; matching is the first one. */
export function reportView(asked: unknown): ReportView {
  return REPORT_VIEWS.find((view) => view === asked) ?? REPORT_VIEWS[0];
}

/** The period in the address, else the one this address leaves out. */
export function reportRange(asked: unknown, preferred: RangeKey): RangeKey {
  return asked === undefined ? preferred : parseRange(asked);
}

/** The first report and the preferred period are left out of the address. */
export function reportHref(
  view: ReportView,
  range: RangeKey,
  preferred = DEFAULT_RANGE,
) {
  const query = new URLSearchParams();
  if (view !== REPORT_VIEWS[0]) query.set("view", view);
  if (range !== preferred) query.set("range", range);
  return query.size ? `/admin/reports?${query}` : "/admin/reports";
}
