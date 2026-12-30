import type { Metadata } from "next";

import { AuthLayout } from "@/features/admin-auth/components/auth-layout";
import { ForgotPasswordForm } from "@/features/admin-auth/components/forgot-form";
import { getAdminMessages } from "@/features/admin/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = await getAdminMessages();
  return {
    title: auth.metaTitle(auth.forgot.title),
    robots: { index: false, follow: false },
  };
}

export default async function ForgotPasswordPage() {
  const t = (await getAdminMessages()).auth.forgot;
  return (
    <AuthLayout title={t.title} description={t.description}>
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
