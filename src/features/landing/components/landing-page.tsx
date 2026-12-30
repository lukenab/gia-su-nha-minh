import { Audience } from "./audience";
import { Commitments } from "./commitments";
import { Faq } from "./faq";
import { FinalCta } from "./final-cta";
import { Hero } from "./hero";
import { Journey } from "./journey";
import styles from "./landing.module.css";
import { RevealController } from "./reveal-controller";
import { SiteShell } from "./site-shell";

const HOME_ID = "trang-chu";

export function LandingPage() {
  return (
    <SiteShell>
      <RevealController rootId={HOME_ID} />
      <div id={HOME_ID} className={`${styles.theme} ${styles.home}`}>
        <Hero />
        <Journey />
        <Commitments />
        <Audience />
        <div className={styles.grid}>
          <Faq />
          <FinalCta />
        </div>
      </div>
    </SiteShell>
  );
}
