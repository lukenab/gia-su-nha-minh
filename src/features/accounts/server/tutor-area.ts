/*
 * What the layout and the pages of a signed-in tutor share. Read once per
 * request; every page asks for it again, so none relies on the layout.
 */
import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";

import { listOwnClasses } from "@/features/classes/server/teaching";

import { getTutorPortal } from "./portal";
import { getAccountSession } from "./session";

export type TutorPortal = NonNullable<
  Awaited<ReturnType<typeof getTutorPortal>>
>;

export const loadAccountArea = cache(async () => {
  try {
    const account = await getAccountSession();
    if (!account) return { kind: "signed-out" } as const;
    if (account.role === "learner")
      return { kind: "learner", account } as const;
    const [portal, rooms] = await Promise.all([
      getTutorPortal(account),
      listOwnClasses(account),
    ]);
    if (!portal) return { kind: "missing" } as const;
    return {
      kind: "tutor",
      account,
      portal,
      rooms,
      /** Nothing to teach yet: only the profile is shown. */
      waiting: !portal.approved && !rooms.length,
    } as const;
  } catch {
    return { kind: "error" } as const;
  }
});

/**
 * For the pages below /account that only tutors have. Everyone else goes to
 * /account, which says what they can see.
 */
export async function requireTutorArea({ waiting = false } = {}) {
  const area = await loadAccountArea();
  if (area.kind === "signed-out") redirect("/login");
  if (area.kind !== "tutor") redirect("/account");
  if (area.waiting && !waiting) redirect("/account/profile");
  return area;
}
