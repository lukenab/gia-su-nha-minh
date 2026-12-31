import type { Viewport } from "next";
import type { ReactNode } from "react";

import { redirect } from "next/navigation";

import {
  LearnerShell,
  TutorShell,
} from "@/features/accounts/components/tutor-shell";
import { loadAccountArea } from "@/features/accounts/server/tutor-area";
import { BreadcrumbProvider } from "@/features/admin/components/breadcrumb";
import { adminFontVariables } from "@/features/admin/fonts";
import { AdminLocaleProvider } from "@/features/admin/i18n/client";
import { optionLabels } from "@/features/admin/i18n/format";
import { adminMessages } from "@/features/admin/i18n/messages";
import { getAdminLocale } from "@/features/admin/i18n/server";
import { tasksOf } from "@/features/classes/room";
import { labelOf } from "@/shared/lib/options";

/** Lets the bottom tab bar reach the screen edge and use the safe-area insets. */
export const viewport: Viewport = { viewportFit: "cover" };

export const dynamic = "force-dynamic";

/** Frame of the learner and tutor areas. */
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
  // The page says what went wrong, in a frame of its own.
  if (area.kind !== "tutor" && area.kind !== "learner") return children;
  const { goal } = optionLabels(locale);
  const { state } = adminMessages[locale].learning;
  return (
    <div className={adminFontVariables}>
      <AdminLocaleProvider locale={locale}>
        <BreadcrumbProvider>
          {area.kind === "tutor" ? (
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
          ) : (
            <LearnerShell
              name={area.account.name}
              email={area.account.email}
              classes={area.portal.courses.map((course) => ({
                id: course.id,
                label: [
                  course.tutor?.name,
                  labelOf(goal, course.goal),
                  !course.room
                    ? state.waiting
                    : !course.room.open && state.ended,
                ]
                  .filter(Boolean)
                  .join(" · "),
                ready: course.room !== null,
              }))}
            >
              {children}
            </LearnerShell>
          )}
        </BreadcrumbProvider>
      </AdminLocaleProvider>
    </div>
  );
}
