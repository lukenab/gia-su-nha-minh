import { journey } from "@/features/landing/content";

import { FlightPath } from "./flight-path";
import styles from "./landing.module.css";

export function Journey() {
  return (
    <section
      id="quy-trinh"
      className={styles.section}
      aria-labelledby="journey-title"
    >
      <div className={styles.shell}>
        <h2 id="journey-title" className={styles.sectionTitle}>
          {journey.title}
        </h2>
        <FlightPath>
          <ol className={styles.steps}>
            {journey.steps.map((step, index) => (
              <li key={step.title}>
                <span className={styles.stepNumber} aria-hidden="true">
                  {index + 1}
                </span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </FlightPath>
      </div>
    </section>
  );
}
