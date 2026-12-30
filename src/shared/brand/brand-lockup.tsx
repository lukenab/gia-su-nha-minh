import { brandFont } from "@/features/admin/fonts";

import styles from "./brand-lockup.module.css";

/** Admin identity: house-shaped G mark with the "Gia Sư Nhà Mình" wordmark. */
export function BrandLockup({
  tone = "auto",
  symbolOnly = false,
}: {
  tone?: "auto" | "dark";
  symbolOnly?: boolean;
}) {
  return (
    <span
      className={`${brandFont.variable} ${styles.lockup}`}
      data-tone={tone}
      aria-hidden="true"
    >
      <svg
        className={styles.mark}
        viewBox="0 0 48 48"
        fill="none"
        focusable="false"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect width="48" height="48" rx="12" fill="#2d6fd2" />
        <path d="M34.5 19.5 24 11 12 20.8V36.5H36V27.5" stroke="#fff" />
        <path d="M36 27.5H26" stroke="#ffb053" />
      </svg>
      {!symbolOnly && <span className={styles.name}>Gia Sư Nhà Mình</span>}
    </span>
  );
}
