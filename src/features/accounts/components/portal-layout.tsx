import type { ReactNode } from "react";

import Link from "next/link";

import {
  AuthFrame,
  AuthPreferences,
} from "@/features/admin-auth/components/auth-frame";
import { adminFontVariables } from "@/features/admin/fonts";
import { AdminLocaleProvider } from "@/features/admin/i18n/client";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { BrandLockup } from "@/shared/brand/brand-lockup";
import { site } from "@/shared/config/site";

import styles from "./portal.module.css";
import { SignOutButton } from "./sign-out-button";

/** Page of a signed-in learner or tutor: header, then the cards. */
export async function PortalLayout({ children }: { children: ReactNode }) {
  const locale = await getAdminLocale();
  const t = adminMessages[locale].account;
  return (
    <div className={adminFontVariables}>
      <AdminLocaleProvider locale={locale}>
        <AuthFrame className={styles.page}>
          <a className={styles.skip} href="#main">
            {t.skip}
          </a>
          <header className={styles.header}>
            <div>
              <Link href="/" aria-label="Gia Sư Nhà Mình">
                <BrandLockup />
              </Link>
              <AuthPreferences />
              <SignOutButton className={styles.button} />
            </div>
          </header>
          <main className={styles.main} id="main" tabIndex={-1}>
            {children}
          </main>
        </AuthFrame>
      </AdminLocaleProvider>
    </div>
  );
}

export function PortalHeading({
  icon,
  tone,
  title,
  children,
}: {
  icon: ReactNode;
  tone: "blue" | "green";
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className={styles.heading}>
      <span className={styles.headingIcon} data-tone={tone}>
        {icon}
      </span>
      <div>
        <h1>{title}</h1>
        {children && <div className={styles.meta}>{children}</div>}
      </div>
    </div>
  );
}

export function Card({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.card}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function Facts({
  items,
}: {
  items: { label: string; value: string; wide?: boolean }[];
}) {
  return (
    <dl className={styles.facts}>
      {items.map((item) => (
        <div key={item.label} data-wide={item.wide || undefined}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export async function HelpCard() {
  const t = adminMessages[await getAdminLocale()].account.help;
  return (
    <Card title={t.title}>
      <p className={styles.note}>{t.text}</p>
      <a
        className={`${styles.button} ${styles.wide}`}
        href={site.facebookUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        {t.action}
        <span className={styles.hidden}> ({t.newTab})</span>
      </a>
    </Card>
  );
}
