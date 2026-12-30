import { commitments } from "@/features/landing/content";

import styles from "./landing.module.css";

const icons = {
  reply: (
    <>
      <circle cx="20" cy="20" r="16" />
      <path d="M20 11v10l7 4" />
    </>
  ),
  checked: (
    <>
      <path d="M31 19V8a3 3 0 0 0-3-3H10a3 3 0 0 0-3 3v24a3 3 0 0 0 3 3h9M13 13h12M13 20h7" />
      <path d="m23 29 5 5 8-10" />
    </>
  ),
  choice: (
    <>
      <path d="M5 7h22a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H14l-6 6v-6H5a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3z" />
      <path d="M35 15a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3v5l-6-5h-8" />
    </>
  ),
};

export function Commitments() {
  return (
    <section
      id="cam-ket"
      className={`${styles.section} ${styles.grid}`}
      aria-labelledby="commitments-title"
    >
      <div className={styles.shell}>
        <h2 id="commitments-title" className={styles.sectionTitle}>
          {commitments.title}
        </h2>
        <ul className={styles.notes}>
          {commitments.items.map((item) => (
            <li key={item.id} data-reveal>
              <svg
                viewBox="0 0 40 40"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {icons[item.id]}
              </svg>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
