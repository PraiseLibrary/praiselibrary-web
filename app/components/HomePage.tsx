// The Home page (layout chosen by Josh, 22 Dec 2026): big search, Song for the day, worship books on a
// shelf with popular albums beside them on wide screens, then Recently added and Popular.
// All wording comes from content/home.txt (see app/lib/homeText.server.ts), so Josh can edit it in GitHub.
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Card } from "../data/types";
import { cleanLine } from "../lib/format";
import { useSongSearch } from "../lib/useSongSearch";
import { useHomeRows } from "./Live";
import { Cover, play, RowHead, splitLabel } from "./Cover";
import { Art, PlayIcon, SongRow } from "./SongRow";
import { SearchResults } from "./SearchPopup";

export type HomeBook = { key: string; title: string; short: string; spine: string; spineInk: string; count: number; year: number | null };
export type HomeData = {
  count: number;
  books: HomeBook[];
  daily: (Card & { refs?: string })[];
  newest: Card[];
  /** Most popular first. */
  albums: { slug: string; title: string; cover: string | null }[];
  text: Record<string, string>;
};
type T = Record<string, string>;

// ---------- Search ----------

function SearchIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>;
}

/** The big search bar. Results appear right underneath as you type; Enter opens the top result. */
function HeroSearch({ t }: { t: T }) {
  const [q, setQ] = useState("");
  const r = useSongSearch(q);
  const navigate = useNavigate();
  const box = useRef<HTMLDivElement>(null);
  const examples = (t["Search examples"] || "").split(",").map((x) => x.trim()).filter(Boolean);
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const first = r.books[0] ? `/books/${r.books[0].key}` : r.hits[0] ? `/song/${r.hits[0].slug}` : null;
      if (first) { e.preventDefault(); navigate(first); }
    } else if (e.key === "ArrowDown") {
      const a = box.current?.querySelector<HTMLElement>(".hs-results a, .hs-results button");
      if (a) { e.preventDefault(); a.focus(); }
    } else if (e.key === "Escape") setQ("");
  };
  return (
    <div ref={box} className="hs">
      <div className="hs-field">
        <SearchIcon />
        <input
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          aria-label="Search songs"
          placeholder={t["Search placeholder"] || "Search songs"}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKey}
        />
        {q && <button type="button" className="hs-clear" aria-label="Clear search" onClick={() => setQ("")}>×</button>}
      </div>
      {!q && examples.length > 0 && (
        <p className="hs-examples">
          {t["Search examples label"] && <span>{t["Search examples label"]}</span>}
          {examples.map((x) => <button key={x} type="button" onClick={() => setQ(x)}>{x}</button>)}
        </p>
      )}
      {q && (
        <div className="hs-results" onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          const items = [...(box.current?.querySelectorAll<HTMLElement>(".hs-results a, .hs-results button") || [])];
          const i = items.indexOf(document.activeElement as HTMLElement);
          e.preventDefault();
          if (e.key === "ArrowUp" && i <= 0) box.current?.querySelector("input")?.focus();
          else items[Math.min(items.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
        }}>
          <SearchResults r={r} limit={8} onMore={() => navigate(`/songs/?q=${encodeURIComponent(r.term)}`)} />
        </div>
      )}
    </div>
  );
}

function HeroText({ t }: { t: T }) {
  return (
    <>
      {t["Stats line"] && <p className="hx-stats">{t["Stats line"]}</p>}
      <h1 className="hx-h">{t["Headline"] || "Praise Library"}</h1>
      {t["Subheading"] && <p className="hx-sub">{t["Subheading"]}</p>}
    </>
  );
}

function Verse({ t }: { t: T }) {
  if (!t["Verse"]) return null;
  return (
    <blockquote className="hx-verse">
      <p>“{t["Verse"]}”</p>
      {t["Verse reference"] && <footer>{t["Verse reference"]}</footer>}
    </blockquote>
  );
}

// ---------- Song for the day ----------

function useDaily(d: HomeData) {
  const [i, setI] = useState(0);
  return { s: d.daily[i % d.daily.length], next: () => setI(i + 1) };
}

function firstLineOf(s: Card) {
  const line = cleanLine(s.firstLine || "");
  return line && line.toLowerCase() !== s.title.toLowerCase() ? line : "";
}

function SongOfDay({ d, t }: { d: HomeData; t: T }) {
  const { s, next } = useDaily(d);
  if (!s) return null;
  const line = firstLineOf(s);
  const { book, num } = splitLabel(s.label);
  return (
    <section className="sod" aria-label={t["Song for the day title"] || "Song for the day"}>
      <div className="sod-art"><Cover s={s} eager /></div>
      <div className="sod-text">
        {t["Song for the day title"] && <h2 className="sod-h">{t["Song for the day title"]}</h2>}
        <Link to={`/song/${s.slug}`} className="sod-title">{s.title}</Link>
        {line && <p className="sod-line">“{line}”</p>}
        {book && <p className="sod-meta">{book}{num ? ` #${num}` : ""}{s.refs ? `, ${s.refs}` : ""}</p>}
        <p className="sod-actions">
          {s.playUrl && <button type="button" className="btn primary" onClick={() => play(s)}><PlayIcon /> {t["Play button"] || "Play"}</button>}
          {t["Open song button"] && <Link className="btn ghost" to={`/song/${s.slug}`}>{t["Open song button"]}</Link>}
          {t["Another song button"] && <button type="button" className="linkbtn sod-next" onClick={next}>↻ {t["Another song button"]}</button>}
        </p>
      </div>
    </section>
  );
}

// ---------- Worship books and popular albums ----------

function Books({ d, t }: { d: HomeData; t: T }) {
  return (
    <section className="books">
      <RowHead title={t["Books title"] || "Worship books"} to="/songs" more={t["Books link"] || undefined} />
      <div className="spineshelf">
        {d.books.map((b, i) => (
          <Link key={b.key} to={`/books/${b.key}`} className={`bookspine ink-${b.spineInk}`} style={{ ["--c" as string]: b.spine, ["--h" as string]: `${[0, 14, 6, 18, 10][i % 5]}px` }}>
            <span className="bookspine-t">{b.title}</span>
            <span className="bookspine-n">{b.count}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Fills the space beside the shelf on wide screens (hidden on phones, see .popalbums in app.css). */
function PopularAlbums({ d, t }: { d: HomeData; t: T }) {
  if (!d.albums.length) return null;
  // Josh asked for most to least popular from RIGHT to LEFT, so the most popular album is drawn last.
  // For left to right, drop the reverse().
  const shown = [...d.albums].reverse();
  return (
    <section className="popalbums">
      <RowHead title={t["Popular albums title"] || "Popular albums"} to="/albums" more={t["Popular albums link"] || undefined} />
      <ul className="albumrow">
        {shown.map((a) => (
          <li key={a.slug}>
            <Link to={`/albums/${a.slug}`} className="albumcard">
              <Art src={a.cover} size={160} />
              <span>{a.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- Recently added and Popular ----------

function ListBlock({ title, to, more, songs }: { title: string; to: string; more?: string; songs: Card[] }) {
  if (!songs.length) return null;
  return (
    <section className="listblock">
      <RowHead title={title} to={to} more={more} />
      <ul className="songlist">{songs.slice(0, 6).map((c) => <SongRow key={c.id} s={c} />)}</ul>
    </section>
  );
}

function Lists({ d, t }: { d: HomeData; t: T }) {
  const home = useHomeRows(12);
  return (
    <div className="lists">
      <ListBlock title={t["Recently added title"] || "Recently added"} to="/songs/?sort=added" more={t["Recently added link"] || undefined} songs={home?.newly.length ? home.newly : d.newest} />
      <ListBlock title={t["Popular title"] || "Popular"} to="/songs" more={t["Popular link"] || undefined} songs={home?.popular || []} />
    </div>
  );
}

export function HomePage({ d, faq }: { d: HomeData; faq: React.ReactNode }) {
  const t = d.text;
  return (
    <div className="home">
      <section className="hero-c">
        <HeroText t={t} />
        <HeroSearch t={t} />
      </section>
      <Verse t={t} />
      <SongOfDay d={d} t={t} />
      <div className="shelfrow">
        <Books d={d} t={t} />
        <PopularAlbums d={d} t={t} />
      </div>
      <Lists d={d} t={t} />
      {faq}
    </div>
  );
}
