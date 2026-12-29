"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
} from "react";

/** Long enough to skip links the pointer only passes over. */
const HOVER_INTENT_MS = 60;

/**
 * Link for the most used admin routes. By default only the loading state of a
 * dynamic page is prefetched; once the pointer rests on this link, a finger
 * touches it or it gets keyboard focus, the page itself starts loading, so
 * most of the wait is over by the time of the click.
 */
export function IntentLink(
  props: Omit<ComponentProps<typeof Link>, "prefetch">,
) {
  const [intent, setIntent] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const cancel = useCallback(() => clearTimeout(timer.current), []);
  const wait = () => {
    cancel();
    timer.current = setTimeout(() => setIntent(true), HOVER_INTENT_MS);
  };
  const leave = () => {
    cancel();
    setIntent(false);
  };
  useEffect(() => cancel, [cancel]);

  return (
    <Link
      {...props}
      prefetch={intent ? true : null}
      onPointerEnter={wait}
      onPointerDown={() => setIntent(true)}
      onPointerLeave={leave}
      onFocus={wait}
      onBlur={leave}
    />
  );
}
