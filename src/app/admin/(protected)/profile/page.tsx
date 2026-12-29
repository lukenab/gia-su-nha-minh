import { redirect } from "next/navigation";

import { requireAdminSession } from "@/features/admin-auth/server/guard";
import { settingsTabHref } from "@/features/admin/settings-page";

export const dynamic = "force-dynamic";

/** The profile is now part of the settings; keeps old links working. */
export default async function ProfilePage() {
  await requireAdminSession();
  redirect(settingsTabHref("account"));
}
