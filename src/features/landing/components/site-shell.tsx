import { bodyFont, displayFont } from "@/features/landing/fonts";

import { AdminShortcut } from "./admin-shortcut";
import { LandingFooter } from "./landing-footer";
import { LandingHeader } from "./landing-header";
import styles from "./landing.module.css";

/**
 * Shared public layout: brand fonts, skip link, header and footer.
 * Used by the home page, the request forms and the legal pages. Pages other
 * than the home page pass `mainClassName` and keep their own background,
 * which starts behind the header.
 */
export function SiteShell({
  children,
  mainClassName,
}: {
  children: React.ReactNode;
  mainClassName?: string;
}) {
  return (
    <div
      className={`${displayFont.variable} ${bodyFont.variable} ${styles.page}`}
    >
      <a className={styles.skipLink} href="#noi-dung">
        Bỏ qua để đến nội dung chính
      </a>
      <LandingHeader />
      <main
        id="noi-dung"
        tabIndex={-1}
        className={
          mainClassName ? `${styles.inner} ${mainClassName}` : undefined
        }
      >
        {children}
      </main>
      <LandingFooter />
      <AdminShortcut />
    </div>
  );
}
