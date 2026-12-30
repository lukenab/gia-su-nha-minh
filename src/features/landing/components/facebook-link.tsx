import { site } from "@/shared/config/site";

import styles from "./landing.module.css";

/** Link to the official Facebook page, opened in a new tab. */
export function FacebookLink({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      className={className}
      href={site.facebookUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <span className={styles.srOnly}> (mở trong thẻ mới)</span>
    </a>
  );
}
