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
import {
  SettingRow,
  SettingsCard,
} from "@/features/admin/components/settings-parts";
import { SettingsRail } from "@/features/admin/components/settings-rail";
import styles from "@/features/admin/components/settings.module.css";
import { WorkflowForm } from "@/features/admin/components/workflow-form";
import { getAdminMessages } from "@/features/admin/i18n/server";
import { getDisplayPreferences } from "@/features/admin/server/preferences";
import { getAdminSettings } from "@/features/admin/server/settings";
import { initialsOf, parseSettingsTab } from "@/features/admin/settings-page";
import { HolidaysPanel } from "@/features/classes/components/holidays-panel";
import { listHolidays } from "@/features/classes/server/holidays";
import { formatDateTime } from "@/shared/lib/format";

export const dynamic = "force-dynamic";

async function DisplayPanel() {
  return <AppearancePanel {...await getDisplayPreferences()} />;
}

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

async function HolidayPanel() {
  const actor = await requireAdminPage();
  const holidays = await listHolidays(actor).catch(() => null);
  return holidays ? (
    <HolidaysPanel holidays={holidays} />
  ) : (
    <p className={styles.error} role="alert">
      {(await getAdminMessages()).classes.holidays.loadError}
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
  return (
    <>
      <SettingsCard title={t.profile}>
        <div className={styles.person}>
          <span aria-hidden="true">{initialsOf(account.name)}</span>
          <div>
            <strong>{account.name}</strong>
            <p>{account.email}</p>
          </div>
        </div>
        <DisplayNameForm initial={account.name} />
        <SettingRow id="email" title={t.email.title} hint={t.email.hint}>
          <span className={styles.rowValue}>{account.email}</span>
        </SettingRow>
        <SettingRow id="created" title={t.created}>
          <span className={styles.rowValue}>
            {account.createdAt ? formatDateTime(account.createdAt) : t.none}
          </span>
        </SettingRow>
      </SettingsCard>
      <SettingsCard title={t.security}>
        <SettingRow
          id="method"
          title={t.method.title}
          hint={
            account.lastLoginAt &&
            t.method.last(formatDateTime(account.lastLoginAt))
          }
        >
          <span className={styles.rowValue}>{t.method[account.method]}</span>
        </SettingRow>
        {account.hasPassword && (
          <PasswordForm
            email={account.email}
            changedAt={
              account.passwordUpdatedAt
                ? formatDateTime(account.passwordUpdatedAt)
                : null
            }
          />
        )}
      </SettingsCard>
    </>
  );
}

const PANELS = {
  appearance: DisplayPanel,
  workflow: WorkflowPanel,
  holidays: HolidayPanel,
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
        <h2 id="settings-group">{t.groups[tab]}</h2>
        <p className={styles.about}>{t.about[tab]}</p>
        <Panel />
      </section>
    </div>
  );
}
