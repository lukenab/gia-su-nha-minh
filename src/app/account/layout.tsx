import type { Viewport } from "next";
import type { ReactNode } from "react";

import { redirect } from "next/navigation";

import { TutorShell } from "@/features/accounts/components/tutor-shell";
import { loadAccountArea } from "@/features/accounts/server/tutor-area";
import { BreadcrumbProvider } from "@/features/admin/components/breadcrumb";
import { adminFontVariables } from "@/features/admin/fonts";
import { AdminLocaleProvider } from "@/features/admin/i18n/client";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { tasksOf } from "@/features/classes/room";

/** Lets the bottom tab bar reach the screen edge and use the safe-area insets. */
export const viewport: Viewport = { viewportFit: "cover" };

export const dynamic = "force-dynamic";

/** Frame of the tutor area. The learner page still brings its own. */
export default async function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [area, locale] = await Promise.all([
    loadAccountArea(),
    getAdminLocale(),
  ]);
  if (area.kind === "signed-out") redirect("/login");
  if (area.kind !== "tutor") return children;
  return (
    <div className={adminFontVariables}>
      <AdminLocaleProvider locale={locale}>
        <BreadcrumbProvider>
          <TutorShell
            name={area.portal.name}
            email={area.account.email}
            tasks={area.rooms.reduce(
              (sum, room) => sum + tasksOf(room).length,
              0,
            )}
            waiting={area.waiting}
          >
            {children}
          </TutorShell>
        </BreadcrumbProvider>
      </AdminLocaleProvider>
    </div>
  );
}
