// Song for the day plays in place on Home. Port of the Bubble site's "stage" (HTML element bTGvt).
//
// The player always lives on document.body, outside React (see cmplayer.js). "Docked" means it is laid
// exactly over a spot in the page (the stage) and moves with it, so changing between the page and the mini
// player never restarts the song. Leaving Home while docked drops it into the mini player; coming back
// to the same song docks it again, unless the visitor minimised it themselves.
type Player = {
  el: HTMLElement; url: string | null; mode: string; playing: boolean;
  load: (item: { url?: string } | null) => void; teardown: () => void; rerender: () => void; resume: () => void;
};
export type DockState = "idle" | "docked" | "away";

let P: Player | null = null;
let stage: { el: HTMLElement; url: string } | null = null;
let auto = false; // in the mini player because the visitor left Home, not because they minimised it
let force = false;
let raf = 0, height = 0;
let state: DockState = "idle";
const listeners = new Set<() => void>();

export const dockState = () => state;
export function onDock(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

const active = () => !!P?.url && !P.el.hidden;
const wanted = (url?: string | null) => !!stage && !!url && stage.url === url && stage.el.isConnected;
function inView() {
  if (!stage) return false;
  const r = stage.el.getBoundingClientRect();
  return r.bottom > 80 && r.top < innerHeight - 80;
}
function setMode(m: string) { if (P) { P.mode = m; P.rerender(); } }

function refresh() {
  const next: DockState = active() && wanted(P!.url) ? (P!.mode === "dock" ? "docked" : "away") : "idle";
  if (next !== state) { state = next; listeners.forEach((f) => f()); }
}
/** Lays the player over the stage, and makes the stage as tall as the player. */
function place(): boolean {
  if (!P || P.mode !== "dock" || !active()) return false;
  if (!wanted(P.url)) { auto = true; setMode("mini"); return false; }
  const el = P.el, st = stage!.el, r = st.getBoundingClientRect();
  if (!el.style.left) { el.style.left = "0px"; el.style.top = "0px"; }
  el.style.width = `${r.width}px`;
  const e = el.getBoundingClientRect(), dx = r.left - e.left, dy = r.top - e.top;
  if (Math.abs(dx) > 0.2) el.style.left = `${parseFloat(el.style.left) + dx}px`;
  if (Math.abs(dy) > 0.2) el.style.top = `${parseFloat(el.style.top) + dy}px`;
  const h = el.offsetHeight;
  if (h && Math.abs(h - height) > 0.5) { height = h; st.style.height = `${h}px`; }
  return true;
}
function loop() { raf = 0; if (place()) raf = requestAnimationFrame(loop); }
function start() { place(); if (!raf) raf = requestAnimationFrame(loop); }
function release() {
  if (P) { P.el.style.left = ""; P.el.style.top = ""; P.el.style.width = ""; }
  height = 0;
  if (stage) stage.el.style.height = "";
}
function onMode() {
  if (!P) return;
  const m = P.el.getAttribute("data-mode");
  if (active() && m === "dock") { auto = false; start(); }
  else {
    release();
    if (m !== "mini") auto = false;
    // "Show player" on the mini player, or shrinking the large view, returns it to the page when that is on screen.
    if (m === "card" && active() && wanted(P.url) && inView()) setMode("dock");
  }
  refresh();
}

/** Call once, after initPlayer(). */
export function initDock() {
  const p = window.CMPlayer as unknown as (Player & { docks?: boolean }) | undefined;
  if (!p?.el || p.docks) return;
  p.docks = true; P = p;
  const load = p.load, teardown = p.teardown;
  p.load = (item) => {
    if (item?.url) {
      if (item.url !== p.url && auto && p.mode === "mini") { p.mode = "card"; auto = false; }
      if (wanted(item.url) && (force || inView())) { if (p.mode !== "expanded") p.mode = "dock"; }
      else if (p.mode === "dock") p.mode = "card";
    }
    load.call(p, item);
    onMode();
  };
  p.teardown = () => { auto = false; if (p.mode === "dock") p.mode = "card"; release(); teardown.call(p); refresh(); };
  new MutationObserver(onMode).observe(p.el, { attributes: true, attributeFilter: ["data-mode", "hidden"] });
}

/** The page's spot for the player, or null when it leaves the page. */
export function setStage(s: { el: HTMLElement; url: string } | null) {
  if (P?.mode === "dock") release();
  stage = s;
  if (P?.mode === "dock") { if (!place()) release(); else start(); }
  else if (auto && active() && P!.mode === "mini" && wanted(P!.url)) setMode("dock");
  refresh();
}

/** Plays the stage's song in the page: `start` loads it, unless it is already open (mini player or paused). */
export function playHere(start?: () => void) {
  if (!P || !stage) return start?.();
  if (!active() || !wanted(P.url)) {
    if (!start) return;
    force = true; // pressed on the card itself, so dock there even if part of the card is off screen
    try { start(); } finally { force = false; }
  }
  else if (P.mode === "dock") P.resume();
  else setMode("dock");
  place();
  // Make sure the player's own buttons can be seen (clear of the header and tab bar: scroll-margin in app.css).
  stage.el.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
