import styles from "./auth.module.css";
import { GoogleIcon } from "./google-icon";

/** Google button below the password form; a plain form, so it needs no script. */
export function GoogleSignIn({
  hidden,
  text,
}: {
  /** Sent along: where to go next, or the activation link's token. */
  hidden: Record<string, string>;
  text: { or: string; google: string };
}) {
  return (
    <>
      <div className={styles.divider}>{text.or}</div>
      <form action="/api/auth/google" method="get">
        {Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <button type="submit" className={`${styles.button} ${styles.outline}`}>
          <GoogleIcon />
          {text.google}
        </button>
      </form>
    </>
  );
}
