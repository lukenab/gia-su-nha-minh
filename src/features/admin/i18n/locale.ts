/*
 * Display language of the admin area and the sign-in pages. The choice is a
 * cookie, so the server already renders the right language; the public site
 * never reads it.
 */
import { adminCookie } from "../preferences.ts";

export const ADMIN_LOCALES = ["vi", "en"] as const;
export type AdminLocale = (typeof ADMIN_LOCALES)[number];

export const DEFAULT_ADMIN_LOCALE: AdminLocale = "vi";
export const ADMIN_LOCALE_COOKIE = "gsnm-admin-lang";

/** Anything that is not a known language (or no cookie) means the default. */
export function parseAdminLocale(
  value: string | null | undefined,
): AdminLocale {
  return (
    ADMIN_LOCALES.find((locale) => locale === value) ?? DEFAULT_ADMIN_LOCALE
  );
}

/**
 * Value for `document.cookie`; `secure` must be false on plain http. Browsers
 * send the cookie of the longer path first and Next.js keeps the last one, so
 * this one also wins over a choice saved earlier with the path /admin.
 */
export function adminLocaleCookie(locale: AdminLocale, secure: boolean) {
  return adminCookie(ADMIN_LOCALE_COOKIE, locale, secure, "/");
}
