/*
 * Admin display language. The choice is a cookie, so the server already
 * renders the right language; public pages never read it.
 */
export const ADMIN_LOCALES = ["vi", "en"] as const;
export type AdminLocale = (typeof ADMIN_LOCALES)[number];

export const DEFAULT_ADMIN_LOCALE: AdminLocale = "vi";
export const ADMIN_LOCALE_COOKIE = "gsnm-admin-lang";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Anything that is not a known language (or no cookie) means the default. */
export function parseAdminLocale(
  value: string | null | undefined,
): AdminLocale {
  return (
    ADMIN_LOCALES.find((locale) => locale === value) ?? DEFAULT_ADMIN_LOCALE
  );
}

/** Value for `document.cookie`; `secure` must be false on plain http. */
export function adminLocaleCookie(locale: AdminLocale, secure: boolean) {
  return [
    `${ADMIN_LOCALE_COOKIE}=${locale}`,
    "Path=/admin",
    `Max-Age=${ONE_YEAR_SECONDS}`,
    "SameSite=Lax",
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}
