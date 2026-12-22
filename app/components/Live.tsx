// Parts of pages that load in the browser after the page appears (fresh data, or this visitor's own history).
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { rpc } from "../lib/supabase";
import { refSlug } from "../lib/format";
import { loadIndex } from "../lib/localSearch";
import { chaptersOf, songsForReading } from "../lib/readings";
import { keyOfHost, orderKeys } from "../lib/sources";
import { SongRow } from "./SongRow";
import type { Card } from "../data/types";

type Row = { id: number; title: string; slug: string; first_line: string | null; book_label: string | null; book_color: string | null; image_url: string | null; composers: string | null; play_embed_url: string | null; match_kind: string | null; source_hosts?: string | null };
const toCard = (r: Row): Card => ({ id: r.id, slug: r.slug, title: r.title, firstLine: r.first_line, label: r.book_label, color: r.book_color, image: r.image_url, playUrl: r.play_embed_url, composers: r.composers || "", sources: orderKeys((r.source_hosts || "").split(",").map(keyOfHost)) });

/** "Newly added" and "Popular" (popularity numbers stay private; only the order is used). */
/** Popular and newly added songs from the database; null while loading, empty lists if it can't answer. */
export function useHomeRows(limit = 12) {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => { rpc<Row[]>("cm_search_songs_v3", { p_sort: "home", p_limit: String(limit) }).then(setRows).catch(() => setRows([])); }, [limit]);
  if (!rows) return null;
  return { newly: rows.filter((r) => r.match_kind === "home:new").map(toCard), popular: rows.filter((r) => r.match_kind === "home:pop").map(toCard) };
}

export function HomeLists() {
  const home = useHomeRows();
  if (!home || (!home.newly.length && !home.popular.length)) return null;
  const { newly, popular } = home;
  return (
    <>
      {popular.length > 0 && (<section><h2 className="label">Popular songs</h2><ul className="songlist">{popular.map((c) => <SongRow key={c.id} s={c} />)}</ul></section>)}
      {newly.length > 0 && (<section><h2 className="label">Newly added</h2><ul className="songlist">{newly.map((c) => <SongRow key={c.id} s={c} />)}</ul><p><Link to="/songs/?sort=added">See all recent additions →</Link></p></section>)}
    </>
  );
}

/** Today's Bible readings (Bible Companion plan). Each reading with songs opens to list them,
 *  using the search index saved on the phone (no extra database call, works offline). */
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function Readings({ chapters }: { chapters?: string[] }) {
  const [rows, setRows] = useState<{ reading_no: number; label: string; song_count: number; date_label: string }[] | null>(null);
  const [today] = useState(() => ymd(new Date()));
  const [day, setDay] = useState(today);
  useEffect(() => {
    let live = true;
    rpc<typeof rows>("cm_daily_readings", { p_date: day }).then((r) => live && setRows(r)).catch(() => live && setRows((old) => old ?? []));
    return () => { live = false; };
  }, [day]);
  if (!rows?.length) return null;
  const have = chapters ? new Set(chapters) : null;
  const step = (n: number) => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() + n); setDay(ymd(d)); };
  return (
    <section className="card readings">
      <div className="readings-head">
        <h2 className="label">{day === today ? "Today's readings" : "Readings"} · {rows[0].date_label}</h2>
        <div className="readings-nav">
          <button type="button" className="btn sq" onClick={() => step(-1)} aria-label="Previous day">‹</button>
          <input type="date" className="input" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} aria-label="Choose a day" />
          <button type="button" className="btn sq" onClick={() => step(1)} aria-label="Next day">›</button>
          {day !== today && <button type="button" className="linkbtn" onClick={() => setDay(today)}>Today</button>}
        </div>
      </div>
      <ul className="plain">
        {rows.map((r) => (
          <li key={`${day}-${r.reading_no}`}>
            {r.song_count > 0 && (!have || have.has(r.label)) ? (
              <ReadingSongs label={r.label} count={r.song_count} />
            ) : (
              <span>{r.label} <span className="muted small">· no songs yet</span></span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ReadingSongs({ label, count }: { label: string; count: number }) {
  const [open, setOpen] = useState(false);
  const [songs, setSongs] = useState<Card[] | null>(null);
  useEffect(() => {
    if (!open || songs) return;
    loadIndex().then((idx) => setSongs(idx ? songsForReading(idx, label) : []));
  }, [open, songs, label]);
  // A range ("Revelation 3–4") links to the first of its chapters.
  const first = chaptersOf(label)[0];
  return (
    <div className="reading">
      <button type="button" className="reading-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        <strong>{label}</strong> <span className="muted small">· {count} song{count > 1 ? "s" : ""}</span> <span aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        songs === null ? <p className="muted small">Loading…</p> : (
          <>
            <ul className="songlist">{songs.map((c) => <SongRow key={c.id} s={c} />)}</ul>
            <p className="small"><Link to={`/bible/${refSlug(first)}`}>All songs on {first} →</Link></p>
          </>
        )
      )}
    </div>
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
