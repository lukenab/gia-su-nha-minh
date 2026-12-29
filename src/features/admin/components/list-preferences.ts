/*
 * How this browser shows a list page: row height and visible columns. Kept
 * in a cookie so the server already renders the table that way.
 */
export type ListPreferences<Column extends string> = {
  compact: boolean;
  columns: Column[];
};

type ListView<Column extends string> = {
  cookie: string;
  /** Every column that can be shown, in table order. */
  columns: readonly Column[];
  defaults: readonly Column[];
};

const listView = <const Column extends string>(view: ListView<Column>) => view;

export const REQUEST_VIEW = listView({
  cookie: "gsnm-admin-requests",
  columns: [
    "goal",
    "level",
    "status",
    "deadline",
    "slots",
    "budget",
    "assignee",
    "received",
  ],
  defaults: ["goal", "status", "deadline", "assignee"],
});
export type RequestColumn = (typeof REQUEST_VIEW.columns)[number];

export const TUTOR_VIEW = listView({
  cookie: "gsnm-admin-tutors",
  columns: [
    "areas",
    "status",
    "accepting",
    "fee",
    "format",
    "experience",
    "slots",
    "submitted",
  ],
  defaults: ["areas", "status", "accepting", "fee"],
});
export type TutorColumn = (typeof TUTOR_VIEW.columns)[number];

export const CONNECTION_VIEW = listView({
  cookie: "gsnm-admin-connections",
  columns: [
    "tutor",
    "goal",
    "status",
    "agreement",
    "payment",
    "updated",
    "updatedBy",
    "recorded",
  ],
  defaults: ["tutor", "status", "payment", "updated"],
});
export type ConnectionColumn = (typeof CONNECTION_VIEW.columns)[number];

/** Value: `standard.goal.status`. Anything else means the defaults. */
export function parseListPreferences<Column extends string>(
  view: ListView<Column>,
  value: string | null | undefined,
): ListPreferences<Column> {
  const [density, ...picked] = (value ?? "").split(".");
  if (density !== "standard" && density !== "compact")
    return { compact: false, columns: [...view.defaults] };
  return {
    compact: density === "compact",
    columns: view.columns.filter((column) => picked.includes(column)),
  };
}

/** Remembers the choice in this browser. */
export function saveListPreferences(
  cookie: string,
  preferences: ListPreferences<string>,
) {
  document.cookie = listCookie(
    cookie,
    preferences,
    window.location.protocol === "https:",
  );
}

/** Value for `document.cookie`; `secure` must be false on plain http. */
export function listCookie(
  cookie: string,
  { compact, columns }: ListPreferences<string>,
  secure: boolean,
) {
  return [
    `${cookie}=${[compact ? "compact" : "standard", ...columns].join(".")}`,
    "Path=/admin",
    `Max-Age=${60 * 60 * 24 * 365}`,
    "SameSite=Lax",
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}
