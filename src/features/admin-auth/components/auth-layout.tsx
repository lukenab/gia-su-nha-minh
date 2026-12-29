import type { ReactNode } from "react";

import Link from "next/link";

import { adminFontVariables } from "@/features/admin/fonts";
import { AdminLocaleProvider } from "@/features/admin/i18n/client";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { BrandLockup } from "@/shared/brand/brand-lockup";

import { AuthFrame, AuthPreferences } from "./auth-frame";
import styles from "./auth.module.css";
import { NotebookArt } from "./notebook-art";

/** Notebook page shared by everyone: sign-in, forgot and reset password. */
export async function AuthLayout({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  const locale = await getAdminLocale();
  const t = adminMessages[locale].auth;
  return (
    <div className={adminFontVariables}>
      <AdminLocaleProvider locale={locale}>
        <AuthFrame>
          <NotebookArt notes={t.notes} />
          <header className={styles.top}>
            <BrandLockup />
            <AuthPreferences />
          </header>
          <main className={styles.card} aria-labelledby="auth-title">
            <div className={styles.heading}>
              <h1 id="auth-title">{title}</h1>
              {description && <p>{description}</p>}
            </div>
            {children}
          </main>
          <footer className={styles.bottom}>
            <Link href="/">{t.publicSite}</Link>
          </footer>
        </AuthFrame>
      </AdminLocaleProvider>
    </div>
  );
}
