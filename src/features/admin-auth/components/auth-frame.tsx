"use client";

import type { ReactNode } from "react";

import { MoonIcon, SunIcon } from "@/features/admin/components/icons";
import { SHELL_INIT_SCRIPT } from "@/features/admin/components/shell-preferences";
import { useAdminTheme } from "@/features/admin/components/use-admin-theme";
import {
  useAdminLocale,
  useSetAdminLocale,
  useT,
} from "@/features/admin/i18n/client";

import styles from "./auth.module.css";

/** Page root; shares the theme and language chosen in the admin area. */
export function AuthFrame({
  className = styles.page,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const { theme } = useAdminTheme();
  return (
    // The script below may set the theme before hydration.
    <div
      className={className}
      data-theme={theme}
      lang={useAdminLocale()}
      suppressHydrationWarning
    >
      <script
        // Runs only from the server HTML; React does not run it afterwards.
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: SHELL_INIT_SCRIPT }}
      />
      {children}
    </div>
  );
}

const LANGUAGES = [
  { value: "vi", short: "VI", name: "Tiếng Việt" },
  { value: "en", short: "EN", name: "English" },
] as const;

export function AuthPreferences() {
  const t = useT().auth;
  const locale = useAdminLocale();
  const setLocale = useSetAdminLocale();
  const { theme, toggleTheme } = useAdminTheme();
  return (
    <div className={styles.preferences}>
      <div className={styles.languages} role="group" aria-label={t.language}>
        {LANGUAGES.map(({ value, short, name }) => (
          <button
            key={value}
            type="button"
            lang={value}
            aria-label={name}
            aria-pressed={value === locale}
            onClick={() => setLocale(value)}
          >
            {short}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={styles.themeButton}
        aria-label={theme === "dark" ? t.toLight : t.toDark}
        onClick={toggleTheme}
      >
        <MoonIcon size={20} />
        <SunIcon size={20} />
      </button>
    </div>
  );
}
