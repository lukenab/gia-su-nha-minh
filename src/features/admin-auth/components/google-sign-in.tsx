import styles from "./auth.module.css";
import { GoogleIcon } from "./google-icon";

/** Google button below the password form; a plain form, so it needs no script. */
export function GoogleSignIn({
  next,
  text,
}: {
  next: string;
  text: { or: string; google: string };
}) {
  return (
    <>
      <div className={styles.divider}>{text.or}</div>
      <form action="/api/auth/google" method="get">
        <input type="hidden" name="next" value={next} />
        <button type="submit" className={`${styles.button} ${styles.outline}`}>
          <GoogleIcon />
          {text.google}
        </button>
      </form>
    </>
  );
}
