"use client";

import { CircleCheck } from "lucide-react";
import { useId } from "react";

import type { ThemePreference } from "./use-admin-theme";

import { rowLabels } from "./settings-parts";
import styles from "./settings.module.css";

const LIGHT = {
  side: "#f3f3f3",
  page: "#fff",
  line: "#dededb",
  ink: "#1c1e22",
};
const DARK = {
  side: "#141619",
  page: "#191b1f",
  line: "#3a3f48",
  ink: "#f0f1f3",
};

/** The admin area drawn small, in fixed colours whatever the theme is. */
function Page({ colors: { side, page, line, ink } }: { colors: typeof LIGHT }) {
  return (
    <>
      <rect width="240" height="132" fill={page} />
      <rect width="58" height="132" fill={side} />
      <rect x="10" y="12" width="38" height="9" rx="3" fill="#2d6fd2" />
      <rect x="72" y="13" width="60" height="8" rx="3" fill={ink} />
      <g fill={line}>
        <rect x="57.5" width="1" height="132" />
        <rect x="10" y="34" width="38" height="6" rx="3" />
        <rect x="10" y="48" width="30" height="6" rx="3" />
        <rect x="10" y="62" width="34" height="6" rx="3" />
        <rect x="72" y="32" width="46" height="26" rx="5" />
        <rect x="126" y="32" width="46" height="26" rx="5" />
        <rect x="180" y="32" width="46" height="26" rx="5" />
        <rect x="72" y="72" width="154" height="6" rx="3" />
        <rect x="72" y="88" width="154" height="6" rx="3" />
        <rect x="72" y="104" width="110" height="6" rx="3" />
      </g>
    </>
  );
}

/** Native radios drawn as pictures of each theme. */
export function ThemePicker({
  id,
  value,
  labels,
  onChange,
}: {
  /** The row's id, which names the group. */
  id: string;
  value: ThemePreference;
  labels: Record<ThemePreference, string>;
  onChange: (value: ThemePreference) => void;
}) {
  const clip = useId();
  return (
    <div className={styles.themes} role="radiogroup" {...rowLabels(id)}>
      {(["light", "dark", "system"] as const).map((theme) => (
        <label className={styles.theme} key={theme}>
          <input
            type="radio"
            name={id}
            value={theme}
            checked={theme === value}
            onChange={() => onChange(theme)}
          />
          <svg viewBox="0 0 240 132" aria-hidden="true">
            <Page colors={theme === "dark" ? DARK : LIGHT} />
            {theme === "system" && (
              <>
                <clipPath id={clip}>
                  <path d="M150 0H240V132H90Z" />
                </clipPath>
                <g clipPath={`url(#${clip})`}>
                  <Page colors={DARK} />
                </g>
              </>
            )}
          </svg>
          <span>
            {labels[theme]}
            <CircleCheck size={18} aria-hidden="true" />
          </span>
        </label>
      ))}
    </div>
  );
}
