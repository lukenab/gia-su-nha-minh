import type { Metadata } from "next";

import Link from "next/link";
import { redirect } from "next/navigation";

import { LearnerPortal } from "@/features/accounts/components/learner-portal";
import {
  HelpCard,
  PortalLayout,
} from "@/features/accounts/components/portal-layout";
import styles from "@/features/accounts/components/portal.module.css";
import { getLearnerPortal } from "@/features/accounts/server/portal";
import { loadAccountArea } from "@/features/accounts/server/tutor-area";
import { renderTime } from "@/features/admin/components/list-view";
import { getAdminMessages } from "@/features/admin/i18n/server";
import { TutorHome } from "@/features/classes/components/tutor-home";

export async function generateMetadata(): Promise<Metadata> {
  const { auth, account } = await getAdminMessages();
  const { kind } = await loadAccountArea();
  return {
    title: auth.metaTitle(
      account[kind === "tutor" || kind === "missing" ? "tutor" : "learner"]
        .title,
    ),
    robots: { index: false, follow: false },
  };
}

export const dynamic = "force-dynamic";

/** First page of a signed-in learner or tutor. */
export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const area = await loadAccountArea();
  if (area.kind === "signed-out") redirect("/login");
  if (area.kind === "tutor") {
    if (area.waiting) redirect("/account/profile");
    return <TutorHome rooms={area.rooms} now={renderTime()} />;
  }
  const { connection } = await searchParams;
  const { account: t } = await getAdminMessages();
  const learner =
    area.kind === "learner"
      ? await getLearnerPortal(area.account).catch(() => null)
      : null;
  return (
    <PortalLayout>
      {learner ? (
        <LearnerPortal
          portal={learner}
          chosen={typeof connection === "string" ? connection : undefined}
        />
      ) : area.kind === "missing" ? (
        <>
          <section className={styles.card}>
            <div className={styles.empty}>
              <h1>{t.tutor.missing}</h1>
            </div>
          </section>
          <HelpCard />
        </>
      ) : (
        <section className={styles.card}>
          <div className={styles.empty} role="alert">
            <h1>{t.checkFailed}</h1>
            <Link href="/account">{t.retry}</Link>
          </div>
        </section>
      )}
    </PortalLayout>
  );
}
