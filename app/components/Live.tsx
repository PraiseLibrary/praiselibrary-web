// Parts of pages that load in the browser after the page appears (fresh data, or this visitor's own history).
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { rpc } from "../lib/supabase";
import { refSlug } from "../lib/format";
import { SongRow } from "./SongRow";
import type { Card } from "../data/types";

type Row = { id: number; title: string; slug: string; first_line: string | null; book_label: string | null; book_color: string | null; image_url: string | null; composers: string | null; play_embed_url: string | null; match_kind: string | null };
const toCard = (r: Row): Card => ({ id: r.id, slug: r.slug, title: r.title, firstLine: r.first_line, label: r.book_label, color: r.book_color, image: r.image_url, playUrl: r.play_embed_url, composers: r.composers || "" });

/** "Newly added" and "Popular" (popularity numbers stay private; only the order is used). */
export function HomeLists() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => { rpc<Row[]>("cm_search_songs_v3", { p_sort: "home", p_limit: "12" }).then(setRows).catch(() => setRows([])); }, []);
  if (!rows?.length) return null;
  const newly = rows.filter((r) => r.match_kind === "home:new").map(toCard);
  const popular = rows.filter((r) => r.match_kind === "home:pop").map(toCard);
  return (
    <>
      {popular.length > 0 && (<section><h2 className="label">Popular songs</h2><ul className="songlist">{popular.map((c) => <SongRow key={c.id} s={c} />)}</ul></section>)}
      {newly.length > 0 && (<section><h2 className="label">Newly added</h2><ul className="songlist">{newly.map((c) => <SongRow key={c.id} s={c} />)}</ul></section>)}
    </>
  );
}

/** Today's Bible readings (Bible Companion plan) with links to songs on those chapters. */
export function Readings({ chapters }: { chapters?: string[] }) {
  const [rows, setRows] = useState<{ reading_no: number; label: string; song_count: number; date_label: string }[] | null>(null);
  useEffect(() => {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    rpc<typeof rows>("cm_daily_readings", { p_date: today }).then(setRows).catch(() => setRows([]));
  }, []);
  if (!rows?.length) return null;
  const have = chapters ? new Set(chapters) : null;
  return (
    <section className="card readings">
      <h2 className="label">Today's readings · {rows[0].date_label}</h2>
      <ul className="plain">
        {rows.map((r) => (
          <li key={r.reading_no}>
            {r.song_count > 0 && (!have || have.has(r.label)) ? (
              <Link to={`/bible/${refSlug(r.label)}`}>{r.label}</Link>
            ) : (
              <span>{r.label}</span>
            )}{" "}
            <span className="muted small">· {r.song_count ? `${r.song_count} song${r.song_count > 1 ? "s" : ""}` : "no songs yet"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---- Recently viewed (kept in this browser only) ----
const KEY = "pl_recent_v1";
export function rememberSong(c: Card) {
  try {
    const list: Card[] = JSON.parse(localStorage.getItem(KEY) || "[]").filter((x: Card) => x.id !== c.id);
    list.unshift(c);
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 12)));
  } catch {}
}
export function RecentlyViewed() {
  const [list, setList] = useState<Card[]>([]);
  useEffect(() => { try { setList(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {} }, []);
  if (!list.length) return null;
  return (
    <section>
      <h2 className="label">Recently viewed</h2>
      <ul className="songlist">{list.slice(0, 6).map((c) => <SongRow key={c.id} s={c} />)}</ul>
    </section>
  );
}

/** Share button: the phone's share sheet where available, otherwise copy the link. */
export function ShareButton({ title, text }: { title: string; text: string }) {
  const [done, setDone] = useState("");
  const share = async () => {
    const url = location.href.split("?")[0];
    try {
      if (navigator.share) { await navigator.share({ title, text, url }); return; }
      await navigator.clipboard.writeText(url); setDone("Link copied");
    } catch { /* cancelled */ }
    setTimeout(() => setDone(""), 2500);
  };
  return (
    <button type="button" className="btn ghost" onClick={share}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14" /></svg>
      {done || "Share"}
    </button>
  );
}
