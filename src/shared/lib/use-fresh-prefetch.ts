import { useEffect, useState } from "react";

/** A little longer than `staleTimes.static` in next.config.ts. */
const REFRESH_MS = 65_000;
const MAX_REFRESHES = 5;

/**
 * Value for the `prefetch` prop of a link. The browser drops a preloaded page
 * after a minute, so the value flips once in a while to load it again for
 * visitors who read for longer. It stops after a few rounds and skips hidden
 * tabs.
 */
export function useFreshPrefetch() {
  const [active, setActive] = useState(true);

  useEffect(() => {
    let rounds = 0;
    let restore: ReturnType<typeof setTimeout>;
    const timer = setInterval(() => {
      if (document.hidden) return;
      setActive(false);
      restore = setTimeout(() => setActive(true), 50);
      rounds += 1;
      if (rounds === MAX_REFRESHES) clearInterval(timer);
    }, REFRESH_MS);
    return () => {
      clearInterval(timer);
      clearTimeout(restore);
    };
  }, []);

  return active || null;
}
