import type { AdminLocale } from "./locale.ts";

/** "5 phút trước", "hôm qua" / "5 minutes ago", "yesterday". */
export function relativeTime(
  iso: string,
  locale: AdminLocale,
  now = Date.now(),
) {
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000);
  if (Math.abs(minutes) < 60) return format.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return format.format(hours, "hour");
  return format.format(Math.round(hours / 24), "day");
}
