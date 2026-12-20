// Port of the live site's "Embed guard" (Bubble element bTHYH).
// When YouTube refuses to play a video on other sites (errors 101/150) or the video has gone (100),
// the player shows a message and a "Watch on YouTube" link, and the site is told once per video.
// Two different visitors reporting within 7 days makes the resource link-only (Edge Function cm-platform-counts).
import { rpc } from "../lib/supabase";
import { NOINDEX } from "../site";

let now: { url: string; songId: number } | null = null;
/** play.ts calls this whenever something starts playing, so a report knows which song and link it is. */
export function setNowPlaying(url: string, songId: number) { now = { url, songId }; }

export function initEmbedGuard(visitor: () => string) {
  if (typeof window === "undefined" || (window as unknown as { __plGuard?: boolean }).__plGuard) return;
  (window as unknown as { __plGuard?: boolean }).__plGuard = true;
  const reported: Record<string, 1> = {};
  let watched: HTMLIFrameElement | null = null;
  const frame = () => {
    const f = document.querySelector<HTMLIFrameElement>(".cmp .cmp-media iframe");
    return f && f.src.includes("youtube.com/embed/") ? f : null;
  };
  const vid = (f: HTMLIFrameElement) => { const i = f.src.indexOf("/embed/"); return i < 0 ? "" : f.src.substr(i + 7, 11); };
  const listen = (f: HTMLIFrameElement) => {
    let n = 0;
    const ping = () => {
      if (!f.isConnected || n++ > 8) return;
      try { f.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: "pl-yt", channel: "widget" }), "*"); } catch { /* ignore */ }
      setTimeout(ping, 600);
    };
    ping();
  };
  const watch = () => {
    const f = frame();
    if (f && f !== watched) { watched = f; listen(f); f.addEventListener("load", () => listen(f)); }
  };
  const show = (f: HTMLIFrameElement, kind: "blocked" | "gone") => {
    const P = window.CMPlayer as unknown as { el?: HTMLElement; mode?: string } | undefined;
    const m = P?.el?.querySelector(".cmp-media");
    if (!m) return;
    const id = vid(f);
    const box = document.createElement("div");
    box.className = "cmp-blocked"; box.setAttribute("role", "alert");
    const p = document.createElement("p");
    p.textContent = kind === "gone" ? "This video is no longer available on YouTube." : "The owner of this video doesn’t allow it to play on other websites.";
    box.appendChild(p);
    if (kind !== "gone" && id) {
      const a = document.createElement("a");
      a.href = `https://www.youtube.com/watch?v=${id}`; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Watch on YouTube";
      box.appendChild(a);
    }
    m.innerHTML = ""; m.appendChild(box);
    if (P?.mode === "mini") P.el?.querySelector<HTMLButtonElement>("[data-a=restore]")?.click();
    if (id && !reported[id]) {
      reported[id] = 1;
      if (!NOINDEX) rpc("cm_track_event", { p_event: kind === "gone" ? "embed_gone" : "embed_blocked", p_song_id: now ? String(now.songId) : "", p_resource_id: now?.url || f.src, p_visitor: visitor() }).catch(() => {});
    }
  };
  window.addEventListener("message", (e) => {
    if (!e.origin || !e.origin.startsWith("https://www.youtube")) return;
    let d = e.data;
    if (typeof d === "string") { try { d = JSON.parse(d); } catch { return; } }
    if (!d || d.event !== "onError") return;
    const f = frame();
    if (!f || e.source !== f.contentWindow) return;
    const c = Number(d.info);
    if (c === 101 || c === 150) show(f, "blocked"); else if (c === 100) show(f, "gone");
  });
  new MutationObserver(watch).observe(document.body, { childList: true, subtree: true });
  watch();
}
