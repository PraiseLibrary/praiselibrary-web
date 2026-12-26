// The Home page. Look and layout chosen by Josh on 26 Dec 2026 ("Illuminated"): big search, the songbooks on a
// shelf, Song for the day, eight topics, popular albums, then Recently added and Popular.
// All wording comes from content/home.txt (see app/lib/homeText.server.ts), so Josh can edit it in GitHub.
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Card } from "../data/types";
import { cleanLine } from "../lib/format";
import { useSongSearch } from "../lib/useSongSearch";
import { useHomeRows } from "./Live";
import { Cover, RowHead, splitLabel } from "./Cover";
import { DayPlayer, playDay } from "./DayPlayer";
import { PlayIcon, SongRow } from "./SongRow";
import { SearchResults } from "./SearchPopup";
import { BookShelf, type ShelfBook } from "./BookShelf";
import { CoverRow } from "./CoverRow";
import { Icon } from "./Icons";

export type HomeData = {
  count: number;
  books: ShelfBook[];
  topics: { slug: string; name: string; to: string }[];
  daily: (Card & { refs?: string })[];
  newest: Card[];
  /** Most popular first. */
  albums: { slug: string; title: string; artist: string | null; cover: string | null }[];
  text: Record<string, string>;
};
type T = Record<string, string>;

// ---------- Search ----------

/** The big search bar. Results appear right underneath as you type; Enter lists them all on the results page. */
function HeroSearch({ t }: { t: T }) {
  const [q, setQ] = useState("");
  const r = useSongSearch(q);
  const navigate = useNavigate();
  const box = useRef<HTMLDivElement>(null);
  const examples = (t["Search examples"] || "").split(",").map((x) => x.trim()).filter(Boolean);
  const showAll = () => { if (r.term) navigate(`/search/?q=${encodeURIComponent(r.term)}`); };
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      showAll();
    } else if (e.key === "ArrowDown") {
      const a = box.current?.querySelector<HTMLElement>(".hs-results a, .hs-results button");
      if (a) { e.preventDefault(); a.focus(); }
    } else if (e.key === "Escape") setQ("");
  };
  return (
    <div ref={box} className="hs">
      <div className="hs-field">
        <Icon name="search" size={26} width={2.2} />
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
        {q && <button type="button" className="hs-clear" onClick={() => setQ("")}>Clear<span className="vh"> search</span></button>}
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
          <SearchResults r={r} limit={8} onMore={showAll} />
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
      <div className="sod-art">{s.playUrl ? <DayPlayer key={s.id} s={s} /> : <Cover s={s} eager />}</div>
      <div className="sod-text">
        {t["Song for the day title"] && <h2 className="sod-h">{t["Song for the day title"]}</h2>}
        <Link to={`/song/${s.slug}`} className="sod-title">{s.title}</Link>
        {line && <p className="sod-line">“{line}”</p>}
        {book && <p className="sod-meta">{book}{num ? ` ${num}` : ""}{s.refs ? `, ${s.refs}` : ""}</p>}
        <p className="sod-actions">
          {s.playUrl && <button type="button" className="btn primary" data-warm={s.playUrl} onClick={() => playDay(s)}><PlayIcon /> {t["Play button"] || "Play"}</button>}
          {t["Open song button"] && <Link className="btn ghost" to={`/song/${s.slug}`}>{t["Open song button"]}</Link>}
          {t["Another song button"] && <button type="button" className="btn plain" onClick={next}><Icon name="again" size={20} width={2} /> {t["Another song button"]}</button>}
        </p>
      </div>
    </section>
  );
}

// ---------- Topics ----------

/** The tiles stay cream in dark mode, because the pictures are painted on white paper. */
function Topics({ d, t }: { d: HomeData; t: T }) {
  return (
    <section className="topics wrap" aria-labelledby="topics-h">
      <h2 id="topics-h">{t["Topics title"] || "Topics"}</h2>
      <ul>
        {d.topics.map((x) => (
          <li key={x.slug}>
            <Link to={x.to} className="topic">
              <img src={`${import.meta.env.BASE_URL}topics/${x.slug}.webp`} alt="" width={374} height={340} loading="lazy" decoding="async" />
              <span>{x.name}<Icon name="next" size={20} width={2} /></span>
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
    <div className="home full">
      <section className="hero wrap">
        <HeroText t={t} />
        <HeroSearch t={t} />
      </section>
      <BookShelf books={d.books} t={t} />
      <div className="wrap"><SongOfDay d={d} t={t} /></div>
      <Topics d={d} t={t} />
      <hr className="rule" />
      <CoverRow
        title={t["Popular albums title"] || "Popular albums"}
        link={t["Popular albums link"] ? { to: "/albums", text: t["Popular albums link"] } : undefined}
        items={d.albums.map((a) => ({ key: a.slug, to: `/albums/${a.slug}`, title: a.title, sub: a.artist, image: a.cover }))}
      />
      <hr className="rule" />
      <div className="wrap"><Lists d={d} t={t} /></div>
      {t["Verse"] && <hr className="rule" />}
      <div className="wrap"><Verse t={t} /></div>
      <div className="wrap">{faq}</div>
    </div>
  );
}
