/** Stationery drawings shared by the home page sections; decoration only. */

export function PlaneShape() {
  return (
    <>
      <path d="M10 52 108 12 74 88 54 62z" fill="#2d6fd2" />
      <path d="M108 12 54 62 50 86 62 72" fill="#8fb8fa" />
    </>
  );
}

export function PaperPlane({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 100" aria-hidden="true">
      <PlaneShape />
    </svg>
  );
}

export function Pencil({
  className,
  waveClassName,
}: {
  className?: string;
  waveClassName?: string;
}) {
  return (
    <svg className={className} viewBox="0 0 280 190" aria-hidden="true">
      <g>
        <g transform="rotate(-24 140 110)">
          <path d="M50 88H214V122H50z" fill="#ff9f43" />
          <path d="M50 99H214" stroke="#e87a1d" strokeWidth="4" />
          <path d="M214 88 254 105 214 122z" fill="#f6d9b4" />
          <path d="M241 99.5 254 105 241 110.5z" fill="#1c2f55" />
          <path d="M34 88h16v34H34z" fill="#b8c2d2" />
          <path d="M34 88a17 17 0 0 0 0 34z" fill="#f29aa8" />
        </g>
      </g>
      <path
        className={waveClassName}
        pathLength="1"
        d="M20 178c24-16 34 12 56 0s30-12 52-2"
        fill="none"
        stroke="#2d6fd2"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Star({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <path
        d="M50 8 61 38 93 39 68 59 77 90 50 72 23 90 32 59 7 39 39 38z"
        fill="none"
        stroke="#ff9f43"
        strokeWidth="6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
