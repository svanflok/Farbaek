/**
 * Drawn artwork for the showroom's concept mockups (ADR 0031): original SVG,
 * nothing fetched, sharp at any size. Colours here belong to the concepts,
 * not to Farbaek's interface.
 */

/** Kumo, the cloud. */
export function KumoCloud({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 150" className={className} aria-hidden>
      <ellipse cx="100" cy="140" rx="58" ry="7" fill="#2a2340" opacity="0.1" />
      <path d="M52 124c-24 0-38-16-36-34 2-17 18-28 34-24 2-24 22-40 46-38 18 2 32 14 36 30 20-6 42 8 44 30 2 20-14 36-36 36z" fill="#ffffff" />
      <path d="M52 124c-24 0-38-16-36-34 2-17 18-28 34-24 2-24 22-40 46-38 18 2 32 14 36 30 20-6 42 8 44 30 2 20-14 36-36 36z" fill="none" stroke="#2a2340" strokeWidth="4" strokeLinejoin="round" />
      <ellipse cx="78" cy="88" rx="6" ry="8" fill="#2a2340" />
      <ellipse cx="122" cy="88" rx="6" ry="8" fill="#2a2340" />
      <circle cx="80" cy="85" r="2" fill="#ffffff" />
      <circle cx="124" cy="85" r="2" fill="#ffffff" />
      <path d="M92 100c4 5 12 5 16 0" fill="none" stroke="#2a2340" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="62" cy="102" rx="9" ry="5" fill="#ff8c69" opacity="0.6" />
      <ellipse cx="138" cy="102" rx="9" ry="5" fill="#ff8c69" opacity="0.6" />
    </svg>
  );
}

/** Kumo's stickers. */
export function Sticker({ kind, className = "" }: { kind: "star" | "drop" | "book" | "heart"; className?: string }) {
  const shapes = {
    star: <path d="M30 6l7 15 16 2-12 11 3 16-14-8-14 8 3-16L7 23l16-2z" fill="#ffe07a" stroke="#2a2340" strokeWidth="3" strokeLinejoin="round" />,
    drop: <path d="M30 6c10 14 18 24 18 34a18 18 0 0 1-36 0c0-10 8-20 18-34z" fill="#9cc3ff" stroke="#2a2340" strokeWidth="3" strokeLinejoin="round" />,
    book: (
      <g stroke="#2a2340" strokeWidth="3" strokeLinejoin="round">
        <path d="M8 14h20a4 4 0 0 1 4 4v30a4 4 0 0 0-4-4H8z" fill="#ff8c69" />
        <path d="M52 14H32a4 4 0 0 0-4 4v30a4 4 0 0 1 4-4h20z" fill="#ffb4a2" />
      </g>
    ),
    heart: <path d="M30 50S8 36 8 22a11 11 0 0 1 22-4 11 11 0 0 1 22 4c0 14-22 28-22 28z" fill="#ff8c69" stroke="#2a2340" strokeWidth="3" strokeLinejoin="round" />,
  };
  return (
    <svg viewBox="0 0 60 60" className={className} aria-hidden>
      <g transform="translate(2 3)" opacity="0.18">
        {shapes[kind]}
      </g>
      {shapes[kind]}
    </svg>
  );
}

/** A progress ring, as Tally's balance. */
export function Ring({ value, track, fill, className = "" }: { value: number; track: string; fill: string; className?: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <circle cx="50" cy="50" r={r} fill="none" stroke={track} strokeWidth="10" />
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={fill}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value)}
        transform="rotate(-90 50 50)"
        className="motion-safe:animate-[showcase-ring_1.6s_cubic-bezier(0.16,1,0.3,1)_both]"
        style={{ ["--ring-from" as string]: String(c) }}
      />
    </svg>
  );
}
