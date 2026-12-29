import type { Metadata } from "next";

import { redirect } from "next/navigation";

import { SignOutButton } from "@/features/accounts/components/sign-out-button";
import { getAccountSession } from "@/features/accounts/server/session";
import { AuthAlert } from "@/features/admin-auth/components/auth-alert";
import { AuthLayout } from "@/features/admin-auth/components/auth-layout";
import { getAdminMessages } from "@/features/admin/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = await getAdminMessages();
  return {
    title: auth.metaTitle(auth.account.title),
    robots: { index: false, follow: false },
  };
}

export const dynamic = "force-dynamic";

/** First page after signing in for learners and tutors. */
export default async function AccountPage() {
  const account = await getAccountSession();
  if (!account) redirect("/login");
  const t = (await getAdminMessages()).auth.account;
  return (
    <AuthLayout title={t.hello(account.name)} description={account.email}>
      <AuthAlert tone="ok">{t.ready[account.role]}</AuthAlert>
      <SignOutButton />
    </AuthLayout>
  );
}
