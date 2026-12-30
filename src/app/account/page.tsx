import type { Metadata } from "next";

import Link from "next/link";
import { redirect } from "next/navigation";

import { LearnerPortal } from "@/features/accounts/components/learner-portal";
import {
  HelpCard,
  PortalLayout,
} from "@/features/accounts/components/portal-layout";
import styles from "@/features/accounts/components/portal.module.css";
import { TutorPortal } from "@/features/accounts/components/tutor-portal";
import {
  getLearnerPortal,
  getTutorPortal,
} from "@/features/accounts/server/portal";
import { getAccountSession } from "@/features/accounts/server/session";
import { getAdminMessages } from "@/features/admin/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { auth, account } = await getAdminMessages();
  const role = (await getAccountSession().catch(() => null))?.role;
  return {
    title: auth.metaTitle(account[role ?? "learner"].title),
    robots: { index: false, follow: false },
  };
}

export const dynamic = "force-dynamic";

async function load() {
  try {
    const account = await getAccountSession();
    if (!account) return "signed-out";
    return account.role === "learner"
      ? { learner: await getLearnerPortal(account) }
      : { tutor: await getTutorPortal(account) };
  } catch {
    return "error";
  }
}

/** Own page of a learner or tutor. */
export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const data = await load();
  if (data === "signed-out") redirect("/login");
  const { connection } = await searchParams;
  const { account: t } = await getAdminMessages();
  return (
    <PortalLayout>
      {data === "error" ? (
        <section className={styles.card}>
          <div className={styles.empty} role="alert">
            <h1>{t.checkFailed}</h1>
            <Link href="/account">{t.retry}</Link>
          </div>
        </section>
      ) : data.learner ? (
        <LearnerPortal
          portal={data.learner}
          chosen={typeof connection === "string" ? connection : undefined}
        />
      ) : data.tutor ? (
        <TutorPortal portal={data.tutor} />
      ) : (
        <>
          <section className={styles.card}>
            <div className={styles.empty}>
              <h1>{t.tutor.missing}</h1>
            </div>
          </section>
          <HelpCard />
        </>
      )}
    </PortalLayout>
  );
}
