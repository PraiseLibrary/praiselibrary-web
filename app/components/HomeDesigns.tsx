// Home page layouts for Josh to choose from (preview only: ?home=1|2|3|4). Every layout keeps the same
// order: big search, Song for the day, worship books, Recently added, Popular. All wording comes from
// content/home.txt (see app/lib/homeText.server.ts), so Josh can edit it in GitHub.
// Once a layout is chosen, the others and the switcher are deleted.
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Card } from "../data/types";
import { cleanLine } from "../lib/format";
import { useSongSearch } from "../lib/useSongSearch";
import { useHomeRows } from "./Live";
import { Cover, play, RowHead, splitLabel, TileRow } from "./Cover";
import { PlayIcon, SongRow } from "./SongRow";
import { SearchResults } from "./SearchPopup";

export type HomeBook = { key: string; title: string; short: string; spine: string; spineInk: string; count: number; year: number | null };
export type HomeData = {
  count: number;
  books: HomeBook[];
  daily: (Card & { refs?: string })[];
  newest: Card[];
  text: Record<string, string>;
};
type T = Record<string, string>;

// ---------- Search ----------

function SearchIcon() {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>;
}

/** The big search bar. Results appear right underneath as you type; Enter opens the top result. */
function HeroSearch({ t, sticky }: { t: T; sticky?: boolean }) {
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
    <div ref={box} className={`hs ${sticky ? "hs-sticky" : ""}`}>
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

function HeroText({ t, h1 = true }: { t: T; h1?: boolean }) {
  return (
    <>
      {t["Stats line"] && <p className="hx-stats">{t["Stats line"]}</p>}
      {h1 ? <h1 className="hx-h">{t["Headline"] || "Praise Library"}</h1> : null}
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

/** style: "feature" (big picture beside the words), "band" (wide strip), "row" (compact). */
function SongOfDay({ d, t, style }: { d: HomeData; t: T; style: "feature" | "band" | "row" }) {
  const { s, next } = useDaily(d);
  if (!s) return null;
  const line = firstLineOf(s);
  const { book, num } = splitLabel(s.label);
  return (
    <section className={`sod sod-${style}`} aria-label={t["Song for the day title"] || "Song for the day"}>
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

// ---------- Worship books ----------

function Books({ d, t, style }: { d: HomeData; t: T; style: "spines" | "covers" | "chips" }) {
  return (
    <section className={`books books-${style}`}>
      <RowHead title={t["Books title"] || "Worship books"} to="/songs" more={t["Books link"] || undefined} />
      {style === "spines" ? (
        <div className="spineshelf">
          {d.books.map((b, i) => (
            <Link key={b.key} to={`/books/${b.key}`} className={`bookspine ink-${b.spineInk}`} style={{ ["--c" as string]: b.spine, ["--h" as string]: `${[0, 14, 6, 18, 10][i % 5]}px` }}>
              <span className="bookspine-t">{b.title}</span>
              <span className="bookspine-n">{b.count}</span>
            </Link>
          ))}
        </div>
      ) : style === "covers" ? (
        <div className="covergrid">
          {d.books.map((b) => (
            <Link key={b.key} to={`/books/${b.key}`} className={`bookcover ink-${b.spineInk}`} style={{ ["--c" as string]: b.spine }}>
              <span className="bc-rule" aria-hidden="true" />
              <span className="bc-title">{b.title}</span>
              <span className="bc-meta">{b.count} songs{b.year ? `, ${b.year}` : ""}</span>
            </Link>
          ))}
        </div>
      ) : (
        <ul className="bookchips">
          {d.books.map((b) => (
            <li key={b.key}>
              <Link to={`/books/${b.key}`} className="bookchip" style={{ ["--c" as string]: b.spine }}>
                <span className="bookchip-dot" aria-hidden="true" />
                <span className="bookchip-t">{b.title}</span>
                <span className="bookchip-n">{b.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------- Recently added and Popular ----------

function useLists(d: HomeData) {
  const home = useHomeRows(12);
  return { recent: home?.newly.length ? home.newly : d.newest, popular: home?.popular || [] };
}

function ListBlock({ title, to, more, songs, style, n }: { title: string; to: string; more?: string; songs: Card[]; style: "rows" | "tiles"; n: number }) {
  if (!songs.length) return null;
  return (
    <section className="listblock">
      <RowHead title={title} to={to} more={more} />
      {style === "tiles" ? <TileRow songs={songs.slice(0, n)} /> : <ul className="songlist">{songs.slice(0, n).map((c) => <SongRow key={c.id} s={c} />)}</ul>}
    </section>
  );
}

function Lists({ d, t, style, n = 6 }: { d: HomeData; t: T; style: "rows" | "tiles"; n?: number }) {
  const { recent, popular } = useLists(d);
  return (
    <div className={`lists lists-${style}`}>
      <ListBlock title={t["Recently added title"] || "Recently added"} to="/songs/?sort=added" more={t["Recently added link"] || undefined} songs={recent} style={style} n={n} />
      <ListBlock title={t["Popular title"] || "Popular"} to="/songs" more={t["Popular link"] || undefined} songs={popular} style={style} n={n} />
    </div>
  );
}

// ---------- The four layouts ----------

/** 1. Centred, like the Bubble site: everything on one centred axis; books as spines on a shelf. */
export function Layout1({ d, faq }: { d: HomeData; faq: React.ReactNode }) {
  const t = d.text;
  return (
    <div className="home-l1">
      <section className="l1-hero">
        <HeroText t={t} />
        <HeroSearch t={t} />
      </section>
      <Verse t={t} />
      <SongOfDay d={d} t={t} style="feature" />
      <Books d={d} t={t} style="spines" />
      <Lists d={d} t={t} style="rows" />
      {faq}
    </div>
  );
}

/** 2. Banner: search on a full-width dark band; Song for the day overlaps its edge; covers and tiles. */
export function Layout2({ d, faq }: { d: HomeData; faq: React.ReactNode }) {
  const t = d.text;
  return (
    <div className="home-l2">
      <section className="l2-band">
        <div className="l2-in">
          <HeroText t={t} />
          <HeroSearch t={t} />
        </div>
      </section>
      <SongOfDay d={d} t={t} style="band" />
      <Books d={d} t={t} style="covers" />
      <Lists d={d} t={t} style="tiles" />
      {faq}
    </div>
  );
}

/** 3. Split: on a wide screen, search and Song for the day stay on the left while the books and
 *  lists sit on the right, so everything is on the first screen. Stacks in order on a phone. */
export function Layout3({ d, faq }: { d: HomeData; faq: React.ReactNode }) {
  const t = d.text;
  return (
    <div className="home-l3">
      <div className="l3-left">
        <HeroText t={t} />
        <HeroSearch t={t} />
        <SongOfDay d={d} t={t} style="feature" />
      </div>
      <div className="l3-right">
        <Books d={d} t={t} style="covers" />
        <Lists d={d} t={t} style="rows" n={5} />
      </div>
      {faq}
    </div>
  );
}

/** 4. Compact: a short heading and a search bar that stays at the top while you scroll;
 *  everything else as tight lists, so more songs fit on a phone screen. */
export function Layout4({ d, faq }: { d: HomeData; faq: React.ReactNode }) {
  const t = d.text;
  return (
    <div className="home-l4">
      <h1 className="l4-h">{t["Headline"] || "Praise Library"}</h1>
      {t["Stats line"] && <p className="hx-stats l4-stats">{t["Stats line"]}</p>}
      <HeroSearch t={t} sticky />
      <SongOfDay d={d} t={t} style="row" />
      <Books d={d} t={t} style="chips" />
      <Lists d={d} t={t} style="rows" n={8} />
      {faq}
    </div>
  );
}
