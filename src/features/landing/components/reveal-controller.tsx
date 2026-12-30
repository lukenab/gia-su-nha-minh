"use client";

import { useEffect } from "react";

import { useReducedMotion } from "@/features/landing/hooks/use-reduced-motion";

/**
 * Marks `data-reveal` elements with `data-in` once they scroll into view.
 * Content stays visible without JavaScript or with reduced motion, because
 * the hidden starting state only applies once `data-motion="on"` is set.
 */
export function RevealController({ rootId }: { rootId: string }) {
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return;
    if (reduced || !("IntersectionObserver" in window)) {
      root.removeAttribute("data-motion");
      return;
    }
    root.setAttribute("data-motion", "on");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-in", "true");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
    );
    root
      .querySelectorAll("[data-reveal]:not([data-in])")
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [reduced, rootId]);

  return null;
}
