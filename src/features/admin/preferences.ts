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

/** The period in the address, else the one this address leaves out. */
export function overviewRange(asked: unknown, preferred: RangeKey): RangeKey {
  return asked === undefined ? preferred : parseRange(asked);
}

/** Only the preferred period has the plain address. */
export function overviewHref(range: RangeKey, preferred = DEFAULT_RANGE) {
  return range === preferred ? "/admin" : `/admin?range=${range}`;
}
