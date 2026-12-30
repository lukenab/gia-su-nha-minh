"use client";

import Link, { useLinkStatus } from "next/link";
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
 * most of the wait is over by the time of the click. With `preload` the page
 * is loaded as soon as the link is on screen.
 */
export function IntentLink({
  preload = false,
  ...props
}: Omit<ComponentProps<typeof Link>, "prefetch"> & { preload?: boolean }) {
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
      prefetch={intent || preload ? true : null}
      onPointerEnter={wait}
      onPointerDown={() => setIntent(true)}
      onPointerLeave={leave}
      onFocus={wait}
      onBlur={leave}
    />
  );
}

/**
 * Put inside a link that only changes the query of the open page: there is no
 * loading state for that, so the styles use this mark to select the link and
 * dim the old content until the new content arrives.
 */
export function LinkPending() {
  return useLinkStatus().pending ? <span data-pending hidden /> : null;
}
