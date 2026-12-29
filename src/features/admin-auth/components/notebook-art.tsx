import styles from "./auth.module.css";

/** Paper notes and stationery around the form; decoration only. */
export function NotebookArt({
  notes,
}: {
  notes: { hello: string; practice: string; together: string };
}) {
  return (
    <div className={styles.art} aria-hidden="true">
      {(["hello", "practice", "together"] as const).map((word) => (
        <div key={word} className={`${styles.note} ${styles[word]}`}>
          {word}
          <small>{notes[word]}</small>
        </div>
      ))}
      <svg className={styles.plane} viewBox="0 0 120 100">
        <path d="M10 52 108 12 74 88 54 62z" fill="#2d6fd2" />
        <path d="M108 12 54 62 50 86 62 72" fill="#8fb8fa" />
      </svg>
      <svg className={styles.pencil} viewBox="0 0 280 190">
        <g transform="rotate(-24 140 110)">
          <path d="M50 88H214V122H50z" fill="#ff9f43" />
          <path d="M50 99H214" stroke="#e87a1d" strokeWidth="4" />
          <path d="M214 88 254 105 214 122z" fill="#f6d9b4" />
          <path d="M241 99.5 254 105 241 110.5z" fill="#1c2f55" />
          <path d="M34 88h16v34H34z" fill="#b8c2d2" />
          <path d="M34 88a17 17 0 0 0 0 34z" fill="#f29aa8" />
        </g>
        <path
          d="M20 178c24-16 34 12 56 0s30-12 52-2"
          fill="none"
          stroke="#2d6fd2"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
      <svg className={styles.star} viewBox="0 0 100 100">
        <path
          d="M50 8 61 38 93 39 68 59 77 90 50 72 23 90 32 59 7 39 39 38z"
          fill="none"
          stroke="#ff9f43"
          strokeWidth="6"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
