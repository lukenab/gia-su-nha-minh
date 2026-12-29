/*
 * How this browser shows the request list: row height and visible columns.
 * Kept in a cookie so the server already renders the table that way.
 */
export const REQUEST_COLUMNS = [
  "goal",
  "level",
  "status",
  "deadline",
  "slots",
  "budget",
  "assignee",
  "received",
] as const;
export type RequestColumn = (typeof REQUEST_COLUMNS)[number];

export type RequestListPreferences = {
  compact: boolean;
  columns: RequestColumn[];
};

export const REQUEST_LIST_COOKIE = "gsnm-admin-requests";
const DEFAULT_COLUMNS: RequestColumn[] = [
  "goal",
  "status",
  "deadline",
  "assignee",
];

/** Value: `standard.goal.status`. Anything else means the defaults. */
export function parseRequestListPreferences(
  value: string | null | undefined,
): RequestListPreferences {
  const [density, ...picked] = (value ?? "").split(".");
  if (density !== "standard" && density !== "compact")
    return { compact: false, columns: DEFAULT_COLUMNS };
  return {
    compact: density === "compact",
    columns: REQUEST_COLUMNS.filter((column) => picked.includes(column)),
  };
}

/** Remembers the choice in this browser. */
export function saveRequestListPreferences(
  preferences: RequestListPreferences,
) {
  document.cookie = requestListCookie(
    preferences,
    window.location.protocol === "https:",
  );
}

/** Value for `document.cookie`; `secure` must be false on plain http. */
export function requestListCookie(
  { compact, columns }: RequestListPreferences,
  secure: boolean,
) {
  return [
    `${REQUEST_LIST_COOKIE}=${[compact ? "compact" : "standard", ...columns].join(".")}`,
    "Path=/admin",
    `Max-Age=${60 * 60 * 24 * 365}`,
    "SameSite=Lax",
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}
