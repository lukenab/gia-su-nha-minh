import type { Metadata } from "next";

import Link from "next/link";

import { inspectAnyResetToken } from "@/features/accounts/server/accounts";
import { AuthAlert } from "@/features/admin-auth/components/auth-alert";
import { AuthLayout } from "@/features/admin-auth/components/auth-layout";
import styles from "@/features/admin-auth/components/auth.module.css";
import { ResetPasswordForm } from "@/features/admin-auth/components/reset-form";
import { getAdminMessages } from "@/features/admin/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = await getAdminMessages();
  return {
    title: auth.metaTitle(auth.reset.title),
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = (await getAdminMessages()).auth.reset;
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  let state: Awaited<ReturnType<typeof inspectAnyResetToken>> | "error" = null;
  try {
    state = await inspectAnyResetToken(token);
  } catch {
    state = "error";
  }

  if (!state || state === "error") {
    return (
      <AuthLayout title={t.invalidTitle}>
        <AuthAlert tone={state === "error" ? "error" : "info"}>
          {state === "error" ? t.checkFailed : t.invalid}
        </AuthAlert>
        <Link
          className={`${styles.button} ${styles.primary}`}
          href="/forgot-password"
        >
          {t.requestNew}
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={state.isFirstPassword ? t.firstTitle : t.title}
      description={t.description}
    >
      <ResetPasswordForm token={token} needsName={state.needsName} />
    </AuthLayout>
  );
}
