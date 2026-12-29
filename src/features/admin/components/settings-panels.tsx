"use client";

import { startTransition, useOptimistic } from "react";

import {
  useAdminLocale,
  useSetAdminLocale,
  useT,
} from "@/features/admin/i18n/client";

import {
  PendingNote,
  rowLabels,
  Segmented,
  SettingRow,
} from "./settings-parts";
import styles from "./settings.module.css";
import { useAdminTheme } from "./use-admin-theme";

/** Language and theme take effect at once; the rest is not available yet. */
export function AppearancePanel() {
  const t = useT().settings.appearance;
  // Shows the new choice while the page is rendered again in that language.
  const [locale, setShownLocale] = useOptimistic(useAdminLocale());
  const setAdminLocale = useSetAdminLocale();
  const { preference, setPreference } = useAdminTheme();
  return (
    <>
      <p className={styles.intro}>{t.intro}</p>
      <SettingRow id="language" title={t.language.title} hint={t.language.hint}>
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
      <SettingRow id="theme" title={t.theme.title} hint={t.theme.hint}>
        <Segmented
          id="theme"
          value={preference}
          options={[
            { value: "light", label: t.theme.light },
            { value: "dark", label: t.theme.dark },
            { value: "system", label: t.theme.system },
          ]}
          onChange={setPreference}
        />
      </SettingRow>
      <PendingNote />
      <SettingRow
        id="density"
        title={t.density.title}
        hint={t.density.hint}
        pending
      >
        <Segmented
          id="density"
          value="standard"
          options={[
            { value: "standard", label: t.density.standard },
            { value: "compact", label: t.density.compact },
          ]}
          disabled
        />
      </SettingRow>
      <SettingRow
        id="period"
        title={t.period.title}
        hint={t.period.hint}
        pending
      >
        <Segmented
          id="period"
          value={30}
          options={[7, 30, 90].map((days) => ({
            value: days,
            label: t.period.days(days),
          }))}
          disabled
        />
      </SettingRow>
    </>
  );
}

/** Nothing here is available yet. */
export function NotificationsPanel() {
  const t = useT().settings.notifications;
  return (
    <>
      <PendingNote />
      {(["requests", "deadline", "tutors", "feedback"] as const).map((kind) => (
        <SettingRow
          key={kind}
          id={`notify-${kind}`}
          title={t[kind].title}
          hint={t[kind].hint}
          pending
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
    </>
  );
}
