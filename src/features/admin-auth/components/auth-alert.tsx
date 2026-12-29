import type { ReactNode } from "react";

import styles from "./auth.module.css";

export function AuthAlert({
  tone,
  children,
}: {
  tone: "error" | "ok" | "info";
  children: ReactNode;
}) {
  const className =
    tone === "error"
      ? styles.alertError
      : tone === "ok"
        ? styles.alertOk
        : styles.alertInfo;
  return (
    <p
      className={`${styles.alert} ${className}`}
      role={tone === "error" ? "alert" : "status"}
    >
      {children}
    </p>
  );
}
