// Opens the connection to a recording's host just before it is likely to be played (pointer over, touch or
// keyboard focus on a Play button, or a song page opening), so the player starts sooner. Ported from the
// Bubble site's "Player warm-up". Nothing is downloaded ahead of time: poor reception in meeting halls.
// Play buttons opt in with data-warm="<the address they play>".

type Host = [origin: string, cors?: boolean];

// Vimeo's player pulls its code and video from further hosts, some without cookies (cors).
const VIMEO: Host[] = [["https://player.vimeo.com"], ["https://f.vimeocdn.com"], ["https://f.vimeocdn.com", true], ["https://vod-adaptive-ak.vimeocdn.com", true]];

function hostsFor(url: string): Host[] {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return [];
    return u.hostname === "player.vimeo.com" ? VIMEO : [[u.origin]];
  } catch { return []; }
}

const seen = new Map<string, number>();

export function warm(url: string | null | undefined) {
  if (!url || typeof document === "undefined") return;
  for (const [origin, cors] of hostsFor(url)) {
    const key = `${origin}${cors ? "|cors" : ""}`;
    if (Date.now() - (seen.get(key) ?? 0) < 9000) continue;
    seen.set(key, Date.now());
    const l = document.createElement("link");
    l.rel = "preconnect";
    l.href = origin;
    if (cors) l.crossOrigin = "anonymous";
    document.head.appendChild(l);
    // Browsers drop an unused connection after a few seconds; removing the tag lets the next touch ask again.
    setTimeout(() => l.remove(), 12000);
  }
}

/** Watches every element with data-warm. Returns the clean-up. */
export function initWarmup() {
  const intent = (e: Event) => warm((e.target as Element | null)?.closest?.<HTMLElement>("[data-warm]")?.dataset.warm);
  const events = ["pointerover", "touchstart", "focusin"] as const;
  events.forEach((n) => document.addEventListener(n, intent, { passive: true }));
  return () => events.forEach((n) => document.removeEventListener(n, intent));
}
