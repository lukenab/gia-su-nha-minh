import type { Metadata } from "next";

import Link from "next/link";

import { ActivateForm } from "@/features/accounts/components/activate-form";
import { inspectInvite } from "@/features/accounts/server/accounts";
import { AuthAlert } from "@/features/admin-auth/components/auth-alert";
import { AuthLayout } from "@/features/admin-auth/components/auth-layout";
import { AuthNotice } from "@/features/admin-auth/components/auth-notice";
import styles from "@/features/admin-auth/components/auth.module.css";
import { GoogleSignIn } from "@/features/admin-auth/components/google-sign-in";
import { googleIsConfigured } from "@/features/admin-auth/server/session";
import { getAdminMessages } from "@/features/admin/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = await getAdminMessages();
  return {
    title: auth.metaTitle(auth.activate.title),
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export const dynamic = "force-dynamic";

/** Opened from the link the team sends; there is no public sign-up. */
export default async function ActivatePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { auth } = await getAdminMessages();
  const t = auth.activate;
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  let invite: Awaited<ReturnType<typeof inspectInvite>> | "error" = null;
  try {
    invite = await inspectInvite(token);
  } catch {
    invite = "error";
  }

  if (!invite || invite === "error") {
    return (
      <AuthLayout title={t.invalidTitle}>
        <AuthAlert tone={invite === "error" ? "error" : "info"}>
          {invite === "error" ? auth.reset.checkFailed : t.invalid}
        </AuthAlert>
        <Link className={`${styles.button} ${styles.primary}`} href="/login">
          {auth.login.title}
        </Link>
      </AuthLayout>
    );
  }

  const errors: Record<string, string> = {
    wrong_email: t.wrongEmail(invite.email),
    google_failed: auth.login.googleFailed,
    google_cancelled: auth.login.googleCancelled,
  };
  const error =
    typeof params.error === "string" ? errors[params.error] : undefined;
  return (
    <AuthLayout title={t.title} description={t.description[invite.role]}>
      {error && (
        <AuthNotice tone="error" title={t.failed}>
          {error}
        </AuthNotice>
      )}
      <dl className={styles.facts}>
        <div>
          <dt>{t.role}</dt>
          <dd>{t.roles[invite.role]}</dd>
        </div>
        <div>
          <dt>{auth.email}</dt>
          <dd>{invite.email}</dd>
        </div>
      </dl>
      <ActivateForm token={token} email={invite.email} />
      {googleIsConfigured() && (
        <GoogleSignIn hidden={{ invite: token }} text={auth.login} />
      )}
      <p className={`${styles.cardFooter} ${styles.terms}`}>
        {t.terms.before} <Link href="/terms">{t.terms.terms}</Link>{" "}
        {t.terms.and} <Link href="/privacy">{t.terms.privacy}</Link>.
      </p>
    </AuthLayout>
  );
}
