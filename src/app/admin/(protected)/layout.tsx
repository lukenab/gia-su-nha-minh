import type { Metadata, Viewport } from "next";

import { requireAdminSession } from "@/features/admin-auth/server/guard";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { BreadcrumbProvider } from "@/features/admin/components/breadcrumb";
import { adminFontVariables } from "@/features/admin/fonts";
import { AdminLocaleProvider } from "@/features/admin/i18n/client";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale, getAdminMessages } from "@/features/admin/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: (await getAdminMessages()).shell.metaTitle,
    robots: { index: false, follow: false },
  };
}

/** Lets the bottom tab bar reach the screen edge and use the safe-area insets. */
export const viewport: Viewport = { viewportFit: "cover" };

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, locale] = await Promise.all([
    requireAdminSession(),
    getAdminLocale(),
  ]);

  return (
    <div className={adminFontVariables}>
      <AdminLocaleProvider locale={locale}>
        <BreadcrumbProvider>
          <AdminShell
            operator={session.operator}
            email={
              session.method === "local"
                ? adminMessages[locale].shell.account.localSignIn
                : session.email
            }
          >
            {children}
          </AdminShell>
        </BreadcrumbProvider>
      </AdminLocaleProvider>
    </div>
  );
}
