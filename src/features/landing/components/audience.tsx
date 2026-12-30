import Link from "next/link";

import { audience } from "@/features/landing/content";

import { ArrowRight } from "./icons";
import styles from "./landing.module.css";

export function Audience() {
  return (
    <section
      id="danh-cho-ai"
      className={styles.section}
      aria-labelledby="audience-title"
    >
      <div className={styles.shell}>
        <h2 id="audience-title" className={styles.sectionTitle}>
          {audience.title}
        </h2>
        <ul className={styles.cards}>
          {audience.groups.map((group) => (
            <li key={group.title} data-reveal>
              <h3>{group.title}</h3>
              <p>{group.text}</p>
              <Link className={styles.link} href={group.href} prefetch>
                {group.cta} <ArrowRight />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
