import Link from "next/link";

import { BrandLockup } from "@/shared/brand/brand-lockup";

import styles from "./landing.module.css";

/** Brand mark and name, linking to the home page. */
export function BrandLogo() {
  return (
    <Link
      href="/"
      className={styles.brand}
      aria-label="Gia Sư Nhà Mình, về trang chủ"
    >
      <BrandLockup />
    </Link>
  );
}
