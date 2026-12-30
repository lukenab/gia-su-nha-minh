import Link from "next/link";

import { LEARNER_REQUEST_HREF, footer } from "@/features/landing/content";
import {
  PRIVACY_HREF,
  TERMS_HREF,
  TUTOR_APPLICATION_HREF,
} from "@/shared/config/site";

import { BrandLogo } from "./brand-logo";
import { FacebookLink } from "./facebook-link";
import styles from "./landing.module.css";

export function LandingFooter() {
  return (
    <footer className={`${styles.theme} ${styles.footer}`}>
      <div className={`${styles.shell} ${styles.footerGrid}`}>
        <div className={styles.footerBrand}>
          <BrandLogo />
          <p>{footer.about}</p>
        </div>
        <ul>
          <li>
            <Link href="/#quy-trinh">Cách hoạt động</Link>
          </li>
          <li>
            <Link href="/#cau-hoi">Câu hỏi thường gặp</Link>
          </li>
        </ul>
        <ul>
          <li>
            <Link href={LEARNER_REQUEST_HREF}>Tìm gia sư</Link>
          </li>
          <li>
            <Link href={TUTOR_APPLICATION_HREF}>Đăng ký làm gia sư</Link>
          </li>
          <li>
            <FacebookLink>Facebook</FacebookLink>
          </li>
        </ul>
        <ul>
          <li>
            <Link href={PRIVACY_HREF}>Chính sách bảo mật</Link>
          </li>
          <li>
            <Link href={TERMS_HREF}>Điều khoản sử dụng</Link>
          </li>
        </ul>
        <p className={styles.copyright}>© 2026 Gia Sư Nhà Mình</p>
      </div>
    </footer>
  );
}
