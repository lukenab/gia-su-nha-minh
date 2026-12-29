"use client";

import { useRouter } from "next/navigation";
import { startTransition, useOptimistic } from "react";

import {
  useAdminLocale,
  useSetAdminLocale,
  useT,
} from "@/features/admin/i18n/client";
import { RANGES, type RangeKey } from "@/features/admin/overview";
import {
  adminCookie,
  DENSITY_COOKIE,
  RANGE_COOKIE,
  TABLE_DENSITIES,
  type TableDensity,
} from "@/features/admin/preferences";

import {
  rowLabels,
  Segmented,
  SettingRow,
  SettingsCard,
} from "./settings-parts";
import styles from "./settings.module.css";
import { ThemePicker } from "./theme-picker";
import { useAdminTheme } from "./use-admin-theme";

/** Every choice here takes effect at once and stays in this browser. */
export function AppearancePanel({
  density,
  range,
}: {
  density: TableDensity;
  range: RangeKey;
}) {
  const t = useT().settings.appearance;
  const router = useRouter();
  // Show the new choice while the page is rendered again with it.
  const [locale, setShownLocale] = useOptimistic(useAdminLocale());
  const [shownDensity, setShownDensity] = useOptimistic(density);
  const [shownRange, setShownRange] = useOptimistic(range);
  const setAdminLocale = useSetAdminLocale();
  const { preference, setPreference } = useAdminTheme();

  function save(name: string, value: string) {
    document.cookie = adminCookie(
      name,
      value,
      window.location.protocol === "https:",
    );
    router.refresh();
  }

  return (
    <>
      <SettingsCard title={t.display}>
        <SettingRow
          id="language"
          title={t.language.title}
          hint={t.language.hint}
        >
          <Segmented
            id="language"
            value={locale}
            options={[
              { value: "vi", label: "Tiếng Việt", lang: "vi" },
              { value: "en", label: "English", lang: "en" },
            ]}
            onChange={(value) =>
              startTransition(() => {
                setShownLocale(value);
                setAdminLocale(value);
              })
            }
          />
        </SettingRow>
        <SettingRow
          id="theme"
          title={t.theme.title}
          hint={t.theme.hint}
          more={
            <ThemePicker
              id="theme"
              value={preference}
              labels={t.theme}
              onChange={setPreference}
            />
          }
        />
      </SettingsCard>
      <SettingsCard title={t.lists}>
        <SettingRow id="density" title={t.density.title} hint={t.density.hint}>
          <Segmented
            id="density"
            value={shownDensity}
            options={TABLE_DENSITIES.map((value) => ({
              value,
              label: t.density[value],
            }))}
            onChange={(value) =>
              startTransition(() => {
                setShownDensity(value);
                save(DENSITY_COOKIE, value);
              })
            }
          />
        </SettingRow>
        <SettingRow id="period" title={t.period.title} hint={t.period.hint}>
          <Segmented
            id="period"
            value={shownRange}
            options={(Object.keys(RANGES) as RangeKey[]).map((value) => ({
              value,
              label: t.period.days(RANGES[value]),
            }))}
            onChange={(value) =>
              startTransition(() => {
                setShownRange(value);
                save(RANGE_COOKIE, value);
              })
            }
          />
        </SettingRow>
      </SettingsCard>
    </>
  );
}

/** Nothing here is available yet, as the text above the card says. */
export function NotificationsPanel() {
  const t = useT().settings.notifications;
  return (
    <SettingsCard title={t.list}>
      {(["requests", "deadline", "tutors", "feedback"] as const).map((kind) => (
        <SettingRow
          key={kind}
          id={`notify-${kind}`}
          title={t[kind].title}
          hint={t[kind].hint}
          compact
        >
          <button
            type="button"
            role="switch"
            aria-checked={true}
            className={styles.switch}
            disabled
            {...rowLabels(`notify-${kind}`)}
          />
        </SettingRow>
      ))}
    </SettingsCard>
  );
}
