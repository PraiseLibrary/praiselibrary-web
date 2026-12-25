// Plays a playlist through the floating player, using the hooks the player already has
// (P.qBtns, P.onQ, P.onLoad, P.onEnded, P.afterLoad), as the Bubble queue script did.
// Back/Next appear only while the current item came from the playlist; playing anything else
// or closing the player ends playlist mode. Sources that can't report the end of a song
// (Google Drive, Apple Music, Bandcamp) wait for Next.
import { playItem } from "./play";
import type { PItem } from "./playlists";

type QItem = { url: string; songId: number; slug: string; title: string; composers?: string; label?: string | null; resourceId?: number };
type Q = { items: QItem[]; i: number; loading: boolean } | null;

let q: Q = null;
let hooked = false;
const NO_END = new Set(["drive", "apple", "bc"]);

function player() { return typeof window !== "undefined" ? (window.CMPlayer as any) : null; }

// The best recording for each song in a playlist, built daily (playlist-picks.json). Fetched ahead of
// time because Play has to start within the tap, or phones block the sound.
type Picks = Record<string, [string, number]>;
let picks: Picks = {};
let loading: Promise<void> | null = null;
let ready = false;
/** True once the list of recordings has arrived, so "nothing to play" can be trusted. */
export const picksReady = () => ready;
export function loadPicks() {
  loading ??= fetch(`${import.meta.env.BASE_URL}playlist-picks.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((p: Picks) => { picks = p; ready = true; })
    .catch(() => { loading = null; });
  return loading;
}

export function toQueueItem(it: PItem): QItem | null {
  // A recording added by itself plays as chosen; a whole song plays its sung recording, if it has one.
  // (Not the song's stored default, it.pu: that can be a backing track.)
  const pick = it.r ? undefined : picks[it.s];
  const url = it.u || pick?.[0];
  if (!url || !it.g) return null;
  return { url, songId: it.s, slug: it.g, title: it.ti || "Song", composers: it.c, label: it.l ?? null, resourceId: it.r ?? pick?.[1] };
}

function hook() {
  const P = player();
  if (!P || hooked) return;
  hooked = true;
  P.qBtns = (which: "qprev" | "qnext") => {
    if (!q) return "";
    const html = which === "qprev" ? P.btn("qprev", "prev", "Previous song") : P.btn("qnext", "next", "Next song");
    const off = which === "qprev" ? q.i <= 0 : q.i >= q.items.length - 1;
    return off ? html.replace("<button ", "<button disabled ") : html;
  };
  P.onQ = (which: string) => step(which === "qprev" ? -1 : 1);
  P.onLoad = (D: { url?: string } | null) => {
    // Anything loaded that isn't the queue's own next item ends playlist mode.
    if (q && !q.loading) q = null;
    if (!D) q = null;
  };
  P.afterLoad = (_D: unknown, kd: string[]) => {
    const note = P.el?.querySelector(".cmp-note");
    if (q && note && NO_END.has(kd?.[1]) && !note.textContent) note.textContent = `${kd[2] || "This player"} can't tell us when a song ends, so tap Next to carry on.`;
  };
  P.onEnded = () => { if (q && q.i < q.items.length - 1) step(1); };
}

function playAt(i: number) {
  if (!q) return;
  q.i = i;
  q.loading = true;
  const it = q.items[i];
  playItem({ songId: it.songId, slug: it.slug, title: it.title, composers: it.composers, label: it.label, url: it.url, resourceId: it.resourceId });
  q.loading = false;
  player()?.rerender?.();
}
function step(by: number) {
  if (!q) return;
  const j = q.i + by;
  if (j >= 0 && j < q.items.length) playAt(j);
}

/** Start playing a playlist from item `start` (skipping items with nothing to play). */
export function playQueue(items: PItem[], start = 0) {
  hook();
  const list = items.map(toQueueItem);
  const playable = list.filter(Boolean) as QItem[];
  if (!playable.length) return;
  const first = list.slice(start).find(Boolean) || playable[0];
  q = { items: playable, i: 0, loading: false };
  playAt(playable.indexOf(first));
}
