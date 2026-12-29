"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, use, useCallback, type ReactNode } from "react";

import {
  adminLocaleCookie,
  DEFAULT_ADMIN_LOCALE,
  type AdminLocale,
} from "./locale";
import { adminMessages } from "./messages";
import { pageLocale } from "./routes";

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

/** Language of the open page's content: English until it is converted. */
export function usePageLocale() {
  return pageLocale(usePathname(), useAdminLocale());
}

/** Like `useT`, for components also used on pages that are still English. */
export function usePageT() {
  return adminMessages[usePageLocale()];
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
