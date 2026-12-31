"use client";

import { useSearchParams } from "next/navigation";

/** Keeps the class a learner chose while they go from page to page. */
export function useClassHref() {
  const asked = useSearchParams().get("class");
  return {
    asked,
    withClass: (path: string) =>
      asked ? `${path}?class=${encodeURIComponent(asked)}` : path,
  };
}
