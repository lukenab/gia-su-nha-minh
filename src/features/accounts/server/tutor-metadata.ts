import "server-only";
import type { Metadata } from "next";

import { getAdminMessages } from "@/features/admin/i18n/server";

/** Browser tab title of a page of the learner area. */
export async function learnerMetadata(
  page: "schedule" | "syllabus" | "results" | "class",
): Promise<Metadata> {
  const { auth, learning } = await getAdminMessages();
  return {
    title: auth.metaTitle(learning.nav[page]),
    robots: { index: false, follow: false },
  };
}

/** Browser tab title of a page of the tutor area. */
export async function tutorMetadata(
  page: "classes" | "schedule" | "profile",
): Promise<Metadata> {
  const { auth, teaching } = await getAdminMessages();
  return {
    title: auth.metaTitle(teaching.nav[page]),
    robots: { index: false, follow: false },
  };
}
