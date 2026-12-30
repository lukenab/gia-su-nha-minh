"use client";

import { useEffect, useRef } from "react";

import { useReducedMotion } from "@/features/landing/hooks/use-reduced-motion";

import { PaperPlane, PlaneShape } from "./art";
import styles from "./landing.module.css";

const ROUTE = "M14 78C150 20 270 20 416 74S700 122 832 66 1040 40 1140 8";
/** Where the route passes above each step, in the drawing's units. */
const STOPS = [
  { x: 14, y: 78 },
  { x: 416, y: 74 },
  { x: 832, y: 66 },
];
/** The plane is drawn pointing up and to the right, this far from level. */
const NOSE = 41;
/** Same width as the phone layout in landing.module.css. */
const PHONE = "(max-width: 760px)";

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const degrees = (radians: number) => (radians * 180) / Math.PI;

/**
 * Flies a paper plane past the steps as the visitor scrolls: along a curve
 * above them on wide screens, down the column of numbers on phones. Steps the
 * plane has not reached are marked with `data-ahead`. Without JavaScript or
 * with reduced motion the drawing stays in its finished state.
 */
export function FlightPath({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = box.current;
    if (!root) return;
    const route = root.querySelector<SVGPathElement>("[data-route]")!;
    const trail = root.querySelector<SVGPathElement>("[data-trail]")!;
    const plane = root.querySelector<SVGGElement>("[data-plane]")!;
    const glider = root.querySelector<SVGSVGElement>("[data-glider] > svg")!;
    const dots = [...root.querySelectorAll<SVGCircleElement>("circle")];
    const steps = [...root.querySelectorAll<HTMLElement>("li")];
    const phone = window.matchMedia(PHONE);
    const length = route.getTotalLength();

    // The route always moves right, so each stop is found by halving.
    const stops = STOPS.map(({ x }) => {
      let low = 0;
      let high = length;
      for (let i = 0; i < 20; i++) {
        const middle = (low + high) / 2;
        if (route.getPointAtLength(middle).x < x) low = middle;
        else high = middle;
      }
      return low / length;
    });

    const drawWide = (progress: number) => {
      const distance = progress * length;
      const at = route.getPointAtLength(distance);
      const before = route.getPointAtLength(Math.max(0, distance - 6));
      const after = route.getPointAtLength(Math.min(length, distance + 6));
      const heading = degrees(
        Math.atan2(after.y - before.y, after.x - before.x),
      );
      plane.setAttribute(
        "transform",
        `translate(${at.x} ${at.y}) rotate(${heading + NOSE})`,
      );
      trail.style.strokeDashoffset = String(1 - progress);
      stops.forEach((stop, index) => {
        const ahead = progress < stop - 0.004;
        steps[index].toggleAttribute("data-ahead", ahead);
        dots[index].toggleAttribute("data-ahead", ahead);
      });
    };

    const drawPhone = (progress: number) => {
      const tops = steps.map((step) => step.offsetTop);
      const start = tops[0] + 66;
      const y = start + (tops[2] - tops[0]) * progress;
      // Swing left around the numbers 2 and 3 so they stay readable.
      let swing = 0;
      let slope = 0;
      for (const top of tops.slice(1)) {
        const offset = (y - top - 20) / 26;
        const bump = Math.exp(-offset * offset);
        swing += bump;
        slope += ((2 * offset) / 26) * bump * 27;
      }
      const angle = 90 + NOSE - degrees(Math.atan(slope));
      glider.style.transform = `translate(${5 - 27 * swing}px, ${y - 14}px) rotate(${angle}deg)`;
      steps.forEach((step, index) => {
        step.toggleAttribute("data-ahead", y < tops[index]);
        const next = tops[index + 1];
        const flown =
          next === undefined
            ? 1
            : (y - tops[index] - 54) / (next - tops[index] - 30);
        step.style.setProperty("--flown", String(clamp(flown)));
      });
    };

    const draw = (progress: number) =>
      phone.matches ? drawPhone(progress) : drawWide(progress);
    const target = () => {
      if (reduced) return 1;
      const { top, height } = root.getBoundingClientRect();
      const view = window.innerHeight;
      return phone.matches
        ? clamp((view * 0.62 - top) / height)
        : clamp((view * 0.72 - top) / (view * 0.46));
    };

    let current = target();
    let frame = 0;
    let last = 0;
    // Ease towards the scroll position by elapsed time, not by frame count.
    const tick = (time: number) => {
      const goal = target();
      const gap = goal - current;
      const elapsed = last ? Math.min(200, time - last) : 16;
      current =
        Math.abs(gap) < 0.0008
          ? goal
          : current + gap * (1 - Math.exp(-elapsed / 140));
      draw(current);
      last = current === goal ? 0 : time;
      frame = current === goal ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const redraw = () => {
      draw(current);
      wake();
    };

    draw(current);
    // Text wrapping, and so the step positions, can change with the layout.
    const resize = new ResizeObserver(redraw);
    resize.observe(root);
    window.addEventListener("resize", redraw);
    if (!reduced) window.addEventListener("scroll", wake, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("resize", redraw);
      window.removeEventListener("scroll", wake);
    };
  }, [reduced]);

  return (
    <div ref={box} className={styles.flight}>
      <svg className={styles.route} viewBox="0 0 1200 100" aria-hidden="true">
        <defs>
          <mask
            id="flight-trail"
            maskUnits="userSpaceOnUse"
            x="-50"
            y="-50"
            width="1300"
            height="200"
          >
            <path
              data-trail
              d={ROUTE}
              pathLength="1"
              fill="none"
              stroke="#fff"
              strokeWidth="12"
              strokeDasharray="1 2"
            />
          </mask>
        </defs>
        <path data-route className={styles.dashes} d={ROUTE} />
        <path
          className={`${styles.dashes} ${styles.dashesFlown}`}
          d={ROUTE}
          mask="url(#flight-trail)"
        />
        {STOPS.map((stop) => (
          <circle key={stop.x} cx={stop.x} cy={stop.y} r="7" />
        ))}
        <g data-plane transform="translate(1140 8) rotate(23)">
          <svg x="-44" y="-36" width="86" height="72" viewBox="0 0 120 100">
            <PlaneShape />
          </svg>
        </g>
      </svg>
      <div data-glider>
        <PaperPlane className={styles.glider} />
      </div>
      {children}
    </div>
  );
}
