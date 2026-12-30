"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

const MAX_AGE_MS = 60_000;

/**
 * Next.js counts a preloaded page as new each time it is opened, so someone
 * who keeps switching pages could see an old list for as long as they do.
 * Pages still open at once; when the last reload was over a minute ago, the
 * open page is read again in the background and the other copies are dropped.
 */
export function KeepFresh() {
  const router = useRouter();
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const loadedAt = useRef<number>(null);

  useEffect(() => {
    const now = Date.now();
    loadedAt.current ??= now;
    if (now - loadedAt.current < MAX_AGE_MS) return;
    loadedAt.current = now;
    router.refresh();
  }, [pathname, query, router]);

  return null;
}
