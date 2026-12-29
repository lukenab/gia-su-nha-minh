"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useCallback, type ReactNode } from "react";

import {
  adminLocaleCookie,
  DEFAULT_ADMIN_LOCALE,
  type AdminLocale,
} from "./locale";
import { adminMessages } from "./messages";

const LocaleContext = createContext<AdminLocale>(DEFAULT_ADMIN_LOCALE);

/** Set once by the admin layout with the language read on the server. */
export function AdminLocaleProvider({
  locale,
  children,
}: {
  locale: AdminLocale;
  children: ReactNode;
}) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useAdminLocale() {
  return use(LocaleContext);
}

/** Text in the current language: `const t = useT(); t.shell.skip`. */
export function useT() {
  return adminMessages[useAdminLocale()];
}

/**
 * Returns `setAdminLocale(locale)`: remembers the language in this browser
 * and re-renders the current route from the server in it.
 */
export function useSetAdminLocale() {
  const router = useRouter();
  return useCallback(
    (locale: AdminLocale) => {
      document.cookie = adminLocaleCookie(
        locale,
        window.location.protocol === "https:",
      );
      router.refresh();
    },
    [router],
  );
}
