import Link from "next/link";

import {
  LEARNER_REQUEST_HREF,
  hero,
  requestCta,
} from "@/features/landing/content";

import { PaperPlane } from "./art";
import { ArrowRight } from "./icons";
import styles from "./landing.module.css";

export function Hero() {
  return (
    <section
      className={`${styles.hero} ${styles.grid}`}
      aria-labelledby="hero-title"
    >
      <div className={`${styles.shell} ${styles.heroLayout}`}>
        <div>
          <p className={styles.kicker}>{hero.kicker}</p>
          <h1 id="hero-title">
            {hero.title} <span className={styles.mark}>{hero.titleMarked}</span>
          </h1>
          <p className={styles.lead}>{hero.lead}</p>
          <div className={styles.actions}>
            <Link
              className={styles.button}
              href={LEARNER_REQUEST_HREF}
              prefetch
            >
              {requestCta}
            </Link>
            <Link className={styles.link} href="/#quy-trinh">
              {hero.secondaryCta} <ArrowRight />
            </Link>
          </div>
          <div className={styles.goals}>
            <p id="hero-goals">{hero.goalsLabel}</p>
            <ul aria-labelledby="hero-goals">
              {hero.goals.map((goal) => (
                <li key={goal.href}>
                  <Link href={goal.href} prefetch>
                    {goal.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className={styles.sample}>
          <div className={styles.sheet}>
            <h2>{hero.sheetTitle}</h2>
            <dl>
              {hero.sheetRows.map((row) => (
                <div key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <PaperPlane className={styles.samplePlane} />
          <div className={styles.sticky} aria-hidden="true">
            hello
            <small>xin chào</small>
          </div>
        </div>
      </div>
    </section>
  );
}
