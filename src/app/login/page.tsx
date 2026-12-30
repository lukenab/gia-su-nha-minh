import type { Metadata } from "next";

import Link from "next/link";
import { redirect } from "next/navigation";

import { getAccountSession } from "@/features/accounts/server/session";
import { AuthAlert } from "@/features/admin-auth/components/auth-alert";
import { AuthLayout } from "@/features/admin-auth/components/auth-layout";
import { AuthNotice } from "@/features/admin-auth/components/auth-notice";
import styles from "@/features/admin-auth/components/auth.module.css";
import { GoogleSignIn } from "@/features/admin-auth/components/google-sign-in";
import { PasswordLoginForm } from "@/features/admin-auth/components/login-form";
import {
  adminIsConfigured,
  googleIsConfigured,
  isAdminAuthenticated,
} from "@/features/admin-auth/server/session";
import { safeNextPath } from "@/features/admin-auth/server/token";
import { getAdminMessages } from "@/features/admin/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = await getAdminMessages();
  return {
    title: auth.metaTitle(auth.login.title),
    robots: { index: false, follow: false },
  };
}

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await isAdminAuthenticated()) redirect(next);
  // The form still works when the database cannot be read right now.
  if (await getAccountSession().catch(() => null)) redirect("/account");
  const t = (await getAdminMessages()).auth.login;
  const errors: Record<string, string> = {
    not_allowed: t.googleNotAllowed,
    not_activated: t.notActivated,
    suspended: t.suspended,
    google_cancelled: t.googleCancelled,
    google_failed: t.googleFailed,
    google_unavailable: t.googleUnavailable,
  };
  const notices: Record<string, string> = {
    password_set: t.passwordSet,
    signed_out: t.signedOut,
  };
  const error =
    typeof params.error === "string" ? errors[params.error] : undefined;
  const notice =
    typeof params.status === "string" ? notices[params.status] : undefined;

  return (
    <AuthLayout title={t.title} description={t.description}>
      {error && (
        <AuthNotice tone="error" title={t.failed}>
          {error}
        </AuthNotice>
      )}
      {notice && (
        <AuthNotice tone="ok" title={t.done}>
          {notice}
        </AuthNotice>
      )}

      {!adminIsConfigured() ? (
        <AuthAlert tone="info">{t.notConfigured}</AuthAlert>
      ) : (
        <>
          <PasswordLoginForm next={next} />
          {googleIsConfigured() && <GoogleSignIn hidden={{ next }} text={t} />}
        </>
      )}
      <p className={styles.cardFooter}>
        {t.noAccount}
        <br />
        <Link className={styles.textLink} href="/get-started" prefetch>
          {t.findTutor}
        </Link>{" "}
        {t.or}{" "}
        <Link className={styles.textLink} href="/become-a-tutor">
          {t.becomeTutor}
        </Link>
      </p>
    </AuthLayout>
  );
}
