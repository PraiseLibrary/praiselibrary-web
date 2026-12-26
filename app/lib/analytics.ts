// Google Tag Manager plus one "page_view" event per page, with what kind of page it is.
// Loads only on the real site (never on the preview, which is NOINDEX), and only when GTM_ID is set.
// In GTM, a GA4 Event tag on the custom event "pl_page_view" can send page_type, song_id, book and bible_book
// as event parameters, so reports can be split by song, book or Bible book rather than just by address.
import { useEffect } from "react";
import { useLocation } from "react-router";
import { GTM_ID } from "../config";
import { NOINDEX } from "../site";

declare global { interface Window { dataLayer?: Record<string, unknown>[] } }

export const analyticsOn = () => typeof window !== "undefined" && !!GTM_ID && !NOINDEX;

let loaded = false;
function load() {
  if (loaded || !analyticsOn()) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(s);
}

/** Send any named event (play, add_to_playlist, search, filter...) with parameters. */
export function track(event: string, params: Record<string, unknown> = {}) {
  if (!analyticsOn()) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
}

function pageInfo(path: string): Record<string, string> {
  const p = path.replace(import.meta.env.BASE_URL.replace(/\/$/, ""), "").replace(/\/$/, "") || "/";
  const m = p.match(/^\/(song|books|bible|albums|composers)\/([^/]+)/);
  if (m) {
    const kind = { song: "song", books: "book", bible: "bible_chapter", albums: "album", composers: "composer" }[m[1]]!;
    const info: Record<string, string> = { page_type: kind, page_key: m[2] };
    if (kind === "song") info.song_slug = m[2];
    if (kind === "book") info.book = m[2];
    return info;
  }
  const top: Record<string, string> = { "/": "home", "/songs": "all_songs", "/search": "search", "/bible": "by_bible", "/playlists": "playlists", "/about": "about", "/privacy": "privacy", "/donate": "donate", "/albums": "albums", "/composers": "composers" };
  return { page_type: top[p] || "other" };
}

/** Call once in the app shell. Fires after each navigation, once the new page's title is set. */
export function usePageViews() {
  const loc = useLocation();
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!analyticsOn()) return;
    const t = setTimeout(() => {
      track("pl_page_view", {
        page_path: loc.pathname, page_search: loc.search, page_title: document.title,
        ...pageInfo(loc.pathname),
        song_id: document.querySelector<HTMLElement>("[data-song-id]")?.dataset.songId,
      });
    }, 60);
    return () => clearTimeout(t);
  }, [loc.pathname, loc.search]);
}
