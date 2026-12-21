// Four Home page designs for Josh to choose from (preview only: ?home=a|b|c|d). Once one is chosen,
// the others and the switcher are deleted.
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import type { Card } from "../data/types";
import { cleanLine, refSlug } from "../lib/format";
import { useHydrated } from "../lib/hydrated";
import { loadIndex, type Index } from "../lib/localSearch";
import { songsForReading, useReadings, ymd, chaptersOf } from "../lib/readings";
import { useHomeRows } from "./Live";
import { Cover, play, RowHead, splitLabel, TileRow } from "./Cover";
import { PlayIcon, SongRow } from "./SongRow";

export type HomeBook = { key: string; title: string; short: string; spine: string; spineInk: string; count: number; year: number | null };
export type HomeData = {
  count: number;
  resources: number;
  chapters: number;
  books: HomeBook[];
  daily: (Card & { refs?: string })[];
  newest: Card[];
  featured: { reference: string; quote: string | null; count: number; slug: string | null }[];
};

// ---------- shared pieces ----------

function useRecent() {
  const [list, setList] = useState<Card[]>([]);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem("pl_recent_v1") || "[]"); if (Array.isArray(v)) setList(v.filter((x) => x && x.slug)); } catch { /* storage blocked */ } }, []);
  return list;
}

function useOpenSearch() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return () => navigate({ pathname, search: "?search=1" }, { preventScrollReset: true, state: { searchOpenedHere: true } });
}

function SearchPill({ count, wide }: { count: number; wide?: boolean }) {
  const open = useOpenSearch();
  return (
    <button type="button" className={`searchpill ${wide ? "wide" : ""}`} onClick={open}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
      <span>Search {count} songs by title, words, number or passage</span>
    </button>
  );
}

/** Song for today, stepping through the day's picks with "Another song". */
function useDaily(d: HomeData) {
  const [i, setI] = useState(0);
  return { s: d.daily[i % d.daily.length], next: () => setI(i + 1), first: i === 0 };
}

function firstLineOf(s: Card) {
  const line = cleanLine(s.firstLine || "");
  return line && line.toLowerCase() !== s.title.toLowerCase() ? line : "";
}

function BookCover({ b }: { b: HomeBook }) {
  return (
    <Link to={`/books/${b.key}`} className={`bookcover ink-${b.spineInk}`} style={{ ["--c" as string]: b.spine }}>
      <span className="bc-rule" aria-hidden="true" />
      <span className="bc-title">{b.title}</span>
      <span className="bc-meta">{b.count} songs{b.year ? `, ${b.year}` : ""}</span>
    </Link>
  );
}

function DayCard({ d }: { d: HomeData }) {
  const { s, next, first } = useDaily(d);
  if (!s) return null;
  const line = firstLineOf(s);
  return (
    <section className="daycard" aria-label="Song for today">
      <Cover s={s} size={112} />
      <div>
        <h2 className="daycard-h">{first ? "Song for today" : "Another song"}</h2>
        <Link to={`/song/${s.slug}`} className="daycard-title">{s.title}</Link>
        {line && <p className="daycard-line">{line}</p>}
        <p className="daycard-actions">
          <button type="button" className="btn primary" onClick={() => play(s)}><PlayIcon /> Play</button>
          <button type="button" className="btn ghost" onClick={next}>Another song</button>
        </p>
      </div>
    </section>
  );
}

function Faq({ qa }: { qa: [string, string][] }) {
  return (
    <section className="faq quiet">
      <h2>Questions</h2>
      {qa.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </section>
  );
}

// ---------- A: Song for today ----------

export function DesignA({ d, qa }: { d: HomeData; qa: [string, string][] }) {
  const { s, next, first } = useDaily(d);
  const home = useHomeRows();
  const recent = useRecent();
  const newly = home?.newly.length ? home.newly : d.newest;
  const line = s ? firstLineOf(s) : "";
  return (
    <div className="home-a">
      <h1 className="vh">Praise Library: Christadelphian hymns and worship songs</h1>
      {s && (
        <section className="ha-hero" aria-label="Song for today">
          <div className="ha-art"><Cover s={s} eager /></div>
          <div className="ha-text">
            <p className="ha-kicker">{first ? "Song for today" : "Another song"}</p>
            <p className="ha-line">{line || s.title}</p>
            <p className="ha-title"><Link to={`/song/${s.slug}`}>{s.title}</Link>{s.label ? <span> in {splitLabel(s.label).book} {splitLabel(s.label).num && `#${splitLabel(s.label).num}`}</span> : null}</p>
            <p className="ha-actions">
              <button type="button" className="btn primary big" onClick={() => play(s)}><PlayIcon /> Play</button>
              <button type="button" className="btn ghost big" onClick={next}>Another song</button>
            </p>
          </div>
        </section>
      )}
      <SearchPill count={d.count} wide />
      {recent.length > 0 && (<section><RowHead title="Pick up where you left off" /><TileRow songs={recent.slice(0, 8)} /></section>)}
      {home && home.popular.length > 0 && (<section><RowHead title="Popular" to="/songs" /><TileRow songs={home.popular} /></section>)}
      {newly.length > 0 && (<section><RowHead title="Just added" to="/songs/?sort=added" /><TileRow songs={newly} /></section>)}
      <section>
        <RowHead title="Song books" to="/songs" more={`All ${d.count} songs`} />
        <div className="bookrow">{d.books.map((b) => <BookCover key={b.key} b={b} />)}</div>
      </section>
      <Faq qa={qa} />
    </div>
  );
}

// ---------- B: Hymn board ----------

export function DesignB({ d, qa }: { d: HomeData; qa: [string, string][] }) {
  const home = useHomeRows(10);
  const recent = useRecent();
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const [book, setBook] = useState("green");
  const [num, setNum] = useState("");
  const [idx, setIdx] = useState<Index | null>(null);
  useEffect(() => { try { const b = localStorage.getItem("pl_board_book"); if (b && d.books.some((x) => x.key === b)) setBook(b); } catch { /* */ } }, [d.books]);
  useEffect(() => { loadIndex().then(setIdx); }, []);
  const n = parseInt(num.replace(/\D/g, ""), 10);
  const matches = useMemo(() => (idx && Number.isFinite(n) ? idx.songs.filter((e) => e.b.includes(`${book}:${n}`)) : []), [idx, book, n]);
  const cur = d.books.find((b) => b.key === book) || d.books[0];
  const pick = (k: string) => { setBook(k); try { localStorage.setItem("pl_board_book", k); } catch { /* */ } };
  const go = (e: React.FormEvent) => { e.preventDefault(); if (matches[0]) navigate(`/song/${matches[0].s}`); };
  const readings = useReadings(hydrated ? ymd(new Date()) : "");
  const withSongs = readings?.filter((r) => r.song_count > 0) || [];
  return (
    <div className="home-b">
      <div className="hb-top">
        <section className="hb-boardwrap">
          <h1 className="hb-h">What are we singing?</h1>
          <form className="board" onSubmit={go} style={{ ["--c" as string]: cur?.spine }} noValidate>
            <div className="board-books" role="radiogroup" aria-label="Song book">
              {d.books.map((b) => (
                <button key={b.key} type="button" role="radio" aria-checked={b.key === book} className="board-book" style={{ ["--c" as string]: b.spine }} onClick={() => pick(b.key)}>
                  {b.short}
                </button>
              ))}
            </div>
            <label className="board-num">
              <span className="vh">Song number in the {cur?.title}</span>
              <input value={num} onChange={(e) => setNum(e.target.value.replace(/[^\d]/g, "").slice(0, 4))} inputMode="numeric" autoComplete="off" placeholder="#" aria-describedby="board-match" />
            </label>
            <div className="board-match" id="board-match" aria-live="polite">
              {!num ? <span className="board-hint">Type a number from the {cur?.title}</span>
                : matches.length ? matches.map((m) => (
                  <Link key={m.i} to={`/song/${m.s}`} className="board-song">
                    <strong>{m.t}</strong>{m.f && cleanLine(m.f).toLowerCase() !== m.t.toLowerCase() && <span>{cleanLine(m.f)}</span>}
                  </Link>
                ))
                : idx ? <span className="board-hint">No #{n} in the {cur?.title}</span> : <span className="board-hint">Loading…</span>}
            </div>
          </form>
        </section>
        <section className="hb-side">
          <SearchPill count={d.count} />
          <nav className="doors" aria-label="Browse">
            <Link to="/songs" className="door"><strong>All songs</strong><span>{d.count} songs, sorted and filtered</span></Link>
            <Link to="/bible" className="door"><strong>By Bible</strong><span>{d.chapters} chapters with songs</span></Link>
            <Link to="/playlists" className="door"><strong>Playlists</strong><span>Plan what to sing</span></Link>
            <Link to="/bible" className="door"><strong>Today's readings</strong><span>{withSongs.length ? withSongs.map((r) => r.label).join(", ") : readings ? readings.map((r) => r.label).join(", ") : "Songs for the daily readings"}</span></Link>
          </nav>
        </section>
      </div>
      <div className="hb-lists">
        {recent.length > 0 && (<section><RowHead title="Recently viewed" /><ul className="songlist">{recent.slice(0, 5).map((c) => <SongRow key={c.id} s={c} />)}</ul></section>)}
        {home && home.popular.length > 0 && (<section><RowHead title="Popular" to="/songs" /><ul className="songlist">{home.popular.slice(0, 6).map((c) => <SongRow key={c.id} s={c} />)}</ul></section>)}
        {!recent.length && <DayCard d={d} />}
      </div>
      <Faq qa={qa} />
    </div>
  );
}

// ---------- C: The shelf ----------

export function DesignC({ d, qa }: { d: HomeData; qa: [string, string][] }) {
  return (
    <div className="home-c">
      <section className="hc-hero">
        <h1 className="vh">Praise Library: Christadelphian hymns and worship songs</h1>
        <blockquote className="hc-verse">
          <p>Let the word of Christ dwell in you richly in all wisdom; teaching and admonishing one another in psalms and hymns and spiritual songs, singing with grace in your hearts to the Lord.</p>
          <footer>Colossians 3:16</footer>
        </blockquote>
        <div className="hc-shelf">
          {d.books.map((b) => <BookCover key={b.key} b={b} />)}
        </div>
        <SearchPill count={d.count} wide />
      </section>
      <DayCard d={d} />
      {d.featured.length > 0 && (
        <section>
          <RowHead title="Passages to sing" to="/bible" more="By Bible" />
          <ul className="passages">
            {d.featured.map((f) => (
              <li key={f.reference}>
                <Link to={f.slug ? `/bible/${f.slug}` : "/bible"} className="passage">
                  {f.quote && <span className="passage-q">{f.quote.replace(/\s*\([^)]*\)\s*$/, "")}</span>}
                  <span className="passage-ref">{f.reference}</span>
                  <span className="passage-n">{f.count} songs</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Faq qa={qa} />
    </div>
  );
}

// ---------- D: Today ----------

function ReadingBlock({ label, count, idx }: { label: string; count: number; idx: Index | null }) {
  const songs = idx && count ? songsForReading(idx, label) : [];
  const first = chaptersOf(label)[0];
  return (
    <li className="hd-reading">
      <div className="hd-rhead">
        <span className="hd-rlabel">{label}</span>
        <span className="hd-rcount">{count ? `${count} song${count > 1 ? "s" : ""}` : "No songs yet"}</span>
      </div>
      {songs.length > 0 && (
        <>
          <ul className="songlist">{songs.slice(0, 3).map((c) => <SongRow key={c.id} s={c} />)}</ul>
          {songs.length > 3 && <Link className="small" to={`/bible/${refSlug(first)}`}>All songs on {first}</Link>}
        </>
      )}
    </li>
  );
}

export function DesignD({ d, qa }: { d: HomeData; qa: [string, string][] }) {
  const hydrated = useHydrated();
  const today = hydrated ? new Date() : null;
  const readings = useReadings(today ? ymd(today) : "");
  const home = useHomeRows(10);
  const [idx, setIdx] = useState<Index | null>(null);
  useEffect(() => { loadIndex().then(setIdx); }, []);
  const newly = home?.newly.length ? home.newly : d.newest;
  return (
    <div className="home-d">
      <section className="hd-leaf">
        <p className="hd-weekday">{today ? today.toLocaleDateString("en-AU", { weekday: "long" }) : "\u00a0"}</p>
        <h1 className="hd-date">{today ? today.toLocaleDateString("en-AU", { day: "numeric", month: "long" }) : "Today"}</h1>
        <h2 className="hd-sub">Today's readings and the songs that go with them</h2>
        {readings === null ? <p className="muted">Loading today's readings…</p>
          : readings.length ? <ol className="hd-readings">{readings.map((r) => <ReadingBlock key={r.reading_no} label={r.label} count={r.song_count} idx={idx} />)}</ol>
          : <p className="muted">Today's readings need a connection. <Link to="/bible">Find songs by Bible chapter</Link> instead.</p>}
      </section>
      <div className="hd-side">
        <DayCard d={d} />
        <SearchPill count={d.count} />
        {home && home.popular.length > 0 && (<section><RowHead title="Popular" to="/songs" /><ul className="songlist">{home.popular.slice(0, 5).map((c) => <SongRow key={c.id} s={c} />)}</ul></section>)}
        {newly.length > 0 && (<section><RowHead title="Just added" to="/songs/?sort=added" /><ul className="songlist">{newly.slice(0, 4).map((c) => <SongRow key={c.id} s={c} />)}</ul></section>)}
      </div>
      <Faq qa={qa} />
    </div>
  );
}
