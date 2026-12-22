// The Praise Library logo, from the brand kit. Colours come from --mark-spine and --mark-accent in app.css:
// Navy and Gold on light pages, and the kit's reversed version (Paper and Gold) on dark ones.
// Brand rules: don't recolour single spines, add effects, or set the name in another typeface.

export function Mark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg className={`mark ${className}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g fill="var(--mark-spine)">
        <rect x="4" y="56" width="56" height="3.5" rx="1.75" />
        <rect x="6" y="34" width="8" height="22" rx="2" />
        <rect x="16" y="28" width="9" height="28" rx="2" />
        <rect x="38" y="33" width="8" height="23" rx="2" transform="rotate(16 38 56)" />
      </g>
      <g fill="var(--mark-accent)">
        <rect x="27" y="24" width="9" height="32" rx="2" />
        <ellipse cx="41" cy="20" rx="3.6" ry="2.7" transform="rotate(-20 41 20)" />
        <rect x="43.6" y="6" width="1.8" height="14" />
        <ellipse cx="53" cy="15" rx="3.6" ry="2.7" transform="rotate(-20 53 15)" />
        <rect x="55.6" y="1.5" width="1.8" height="13.5" />
        <path d="M43.6 5 L57.4 1 V4.6 L43.6 8.6 Z" />
      </g>
    </svg>
  );
}

/** Mark, name and tagline side by side (the header on every page). */
export function Logo() {
  return (
    <span className="lockup">
      <Mark />
      <span className="lockup-text"><span className="wordmark">Praise Library</span><span className="tagline">Christadelphian Song Resources</span></span>
    </span>
  );
}
