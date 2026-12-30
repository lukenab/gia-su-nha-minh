import Link from "next/link";

import {
  LEARNER_REQUEST_HREF,
  facebookCta,
  finalCta,
  requestCta,
} from "@/features/landing/content";

import { Pencil, Star } from "./art";
import { FacebookLink } from "./facebook-link";
import styles from "./landing.module.css";

export function FinalCta() {
  return (
    <section className={styles.final} aria-labelledby="final-cta-title">
      <div className={styles.shell}>
        <div className={styles.finalBox} data-reveal>
          <Star className={styles.star} />
          <div className={`${styles.sheet} ${styles.finalSheet}`}>
            <h2 id="final-cta-title">
              {finalCta.title}{" "}
              <span className={styles.mark}>{finalCta.titleMarked}</span>
            </h2>
            <p>{finalCta.text}</p>
            <div className={styles.actions}>
              <Link
                className={styles.button}
                href={LEARNER_REQUEST_HREF}
                prefetch
              >
                {requestCta}
              </Link>
              <FacebookLink
                className={`${styles.button} ${styles.buttonOutline}`}
              >
                {facebookCta}
              </FacebookLink>
            </div>
          </div>
          <Pencil className={styles.pencil} waveClassName={styles.wave} />
        </div>
      </div>
    </section>
  );
}
