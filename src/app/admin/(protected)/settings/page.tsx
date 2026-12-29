import { getAccount } from "@/features/admin-auth/server/account";
import {
  requireAdminPage,
  requireAdminSession,
} from "@/features/admin-auth/server/guard";
import {
  DisplayNameForm,
  PasswordForm,
} from "@/features/admin/components/account-forms";
import {
  AppearancePanel,
  NotificationsPanel,
} from "@/features/admin/components/settings-panels";
import { SettingRow } from "@/features/admin/components/settings-parts";
import { SettingsRail } from "@/features/admin/components/settings-rail";
import styles from "@/features/admin/components/settings.module.css";
import { adminStyles } from "@/features/admin/components/ui";
import { WorkflowForm } from "@/features/admin/components/workflow-form";
import { getAdminMessages } from "@/features/admin/i18n/server";
import { getAdminSettings } from "@/features/admin/server/settings";
import { parseSettingsTab } from "@/features/admin/settings-page";
import { formatDateTime } from "@/shared/lib/format";

export const dynamic = "force-dynamic";

async function WorkflowPanel() {
  const actor = await requireAdminPage();
  // Only this group needs the team settings, so only it can fail with them.
  const settings = await getAdminSettings(actor).catch(() => null);
  return settings ? (
    <WorkflowForm initial={settings} />
  ) : (
    <p className={styles.error} role="alert">
      {(await getAdminMessages()).settings.workflow.loadError}
    </p>
  );
}

async function AccountPanel() {
  const identity = await requireAdminSession();
  const t = (await getAdminMessages()).settings.account;
  const account = await getAccount(identity).catch(() => null);
  if (!account)
    return (
      <p className={styles.error} role="alert">
        {t.loadError}
      </p>
    );
  const facts = [
    {
      id: "method",
      title: t.method.title,
      value:
        identity.method === "password" ? t.method.password : t.method.local,
    },
    {
      id: "created",
      title: t.created,
      value: account.createdAt ? formatDateTime(account.createdAt) : t.none,
    },
    {
      id: "last-sign-in",
      title: t.lastSignIn,
      value: account.lastLoginAt ? formatDateTime(account.lastLoginAt) : t.none,
    },
  ];
  return (
    <>
      <DisplayNameForm initial={account.name} />
      <SettingRow id="email" title={t.email.title} hint={t.email.hint}>
        <span className={styles.rowValue}>{account.email}</span>
      </SettingRow>
      {facts.map(({ id, title, value }) => (
        <SettingRow key={id} id={id} title={title}>
          <span className={styles.rowValue}>{value}</span>
        </SettingRow>
      ))}
      <PasswordForm
        email={account.email}
        changedAt={
          account.passwordUpdatedAt
            ? formatDateTime(account.passwordUpdatedAt)
            : null
        }
      />
    </>
  );
}

const PANELS = {
  appearance: AppearancePanel,
  workflow: WorkflowPanel,
  notifications: NotificationsPanel,
  account: AccountPanel,
};

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminSession();
  const tab = parseSettingsTab((await searchParams).tab);
  const t = (await getAdminMessages()).settings;
  const Panel = PANELS[tab];
  return (
    <div className={styles.settings}>
      <SettingsRail active={tab} />
      <section className={styles.panel} aria-labelledby="settings-group">
        {/* The rail already shows the name of the open group. */}
        <h2 className={adminStyles.srOnly} id="settings-group">
          {t.groups[tab]}
        </h2>
        <Panel />
      </section>
    </div>
  );
}
