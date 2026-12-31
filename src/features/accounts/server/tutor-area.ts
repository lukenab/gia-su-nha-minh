/*
 * What the layout and the pages of a signed-in learner or tutor share. Read
 * once per request; every page asks for it again, so none relies on the
 * layout.
 */
import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";

import { listOwnClasses } from "@/features/classes/server/teaching";

import { getLearnerPortal, getTutorPortal } from "./portal";
import { getAccountSession } from "./session";

export type TutorPortal = NonNullable<
  Awaited<ReturnType<typeof getTutorPortal>>
>;

export const loadAccountArea = cache(async () => {
  try {
    const account = await getAccountSession();
    if (!account) return { kind: "signed-out" } as const;
    if (account.role === "learner")
      return {
        kind: "learner",
        account,
        portal: await getLearnerPortal(account),
      } as const;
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

export type PageQuery = Promise<Record<string, string | string[] | undefined>>;

/**
 * For the pages only learners have. `?class=` picks one of their own classes;
 * anything else in it shows the first.
 */
export async function requireLearnerArea(searchParams: PageQuery) {
  const [area, { class: asked }] = await Promise.all([
    loadAccountArea(),
    searchParams,
  ]);
  if (area.kind === "signed-out") redirect("/login");
  if (area.kind !== "learner") redirect("/account");
  const { courses } = area.portal;
  const chosen = courses.find(({ id }) => id === asked);
  return { ...area, course: chosen ?? courses[0], chosen };
}

/** A learner's class with its lessons; until it opens there is one page. */
export async function requireStudyRoom(searchParams: PageQuery) {
  const { course, chosen } = await requireLearnerArea(searchParams);
  if (!course?.room)
    redirect(`/account/class${chosen ? `?class=${chosen.id}` : ""}`);
  return { room: course.room, tutor: course.tutor?.name ?? "" };
}
