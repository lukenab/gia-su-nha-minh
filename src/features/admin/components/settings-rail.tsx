"use client";

import { useEffect, useRef, type ComponentType } from "react";

import { useT } from "@/features/admin/i18n/client";
import {
  SETTINGS_TABS,
  settingsTabHref,
  type SettingsTab,
} from "@/features/admin/settings-page";

import {
  AppearanceIcon,
  BellIcon,
  CalendarIcon,
  UserIcon,
  WorkflowIcon,
  type IconProps,
} from "./icons";
import { IntentLink, LinkPending } from "./intent-link";
import styles from "./settings.module.css";

const ICONS: Record<SettingsTab, ComponentType<IconProps>> = {
  appearance: AppearanceIcon,
  workflow: WorkflowIcon,
  holidays: CalendarIcon,
  notifications: BellIcon,
  account: UserIcon,
};

export function SettingsRail({ active }: { active: SettingsTab }) {
  const messages = useT();
  const t = messages.settings.groups;
  const railRef = useRef<HTMLElement>(null);

  // On phones the row scrolls sideways; keep the open group in view.
  useEffect(() => {
    const rail = railRef.current;
    const link = rail?.querySelector<HTMLElement>("[aria-current]");
    if (!rail || !link) return;
    const box = rail.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    rail.scrollLeft += item.left + item.width / 2 - (box.left + box.width / 2);
  }, [active]);

  return (
    <nav className={styles.rail} aria-label={t.label} ref={railRef}>
      {/* The header already has this as the page heading. */}
      <p className={styles.railTitle} aria-hidden="true">
        {messages.shell.pages.settings.title}
      </p>
      {SETTINGS_TABS.map((tab) => {
        const Icon = ICONS[tab];
        return (
          <IntentLink
            key={tab}
            href={settingsTabHref(tab)}
            className={styles.railLink}
            aria-current={tab === active ? "page" : undefined}
            scroll={false}
            preload
          >
            <Icon />
            {t[tab]}
            <LinkPending />
          </IntentLink>
        );
      })}
    </nav>
  );
}
