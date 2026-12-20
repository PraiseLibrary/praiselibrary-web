import type React from "react";
import { useEffect, useState } from "react";
import { Link, useLoaderData, useSearchParams } from "react-router";
import { db } from "../data/db.server";
import { seo } from "../lib/seo";
import { CANON, bibleBookOf, refSlug } from "../lib/format";
import { loadIndex } from "../lib/localSearch";
import { useHydrated } from "../lib/hydrated";
import { Readings } from "../components/Live";
import { SongRow } from "../components/SongRow";
import type { Card } from "../data/types";

// The 66 books in order, as named in the database ("Psalm" is singular there).
const BOOKS = CANON.filter((b) => b !== "Psalms" && b !== "Song of Songs");
const NT_START = BOOKS.indexOf("Matthew");
const SHORT: Record<string, string> = { Deuteronomy: "Deut.", Ecclesiastes: "Eccles.", "Song of Solomon": "Song of Sol.", Lamentations: "Lament.", "1 Thessalonians": "1 Thess.", "2 Thessalonians": "2 Thess.", Philippians: "Philipp.", "1 Chronicles": "1 Chron.", "2 Chronicles": "2 Chron.", Zephaniah: "Zeph.", "2 Corinthians": "2 Cor.", "1 Corinthians": "1 Cor." };

export function loader() {
  const { chapters, byChapter, featured: feat } = db();
  const books = BOOKS.map((name, i) => {
    const alias = name === "Psalm" ? ["Psalm", "Psalms"] : name === "Song of Solomon" ? ["Song of Solomon", "Song of Songs"] : [name];
    const chs = chapters.filter((c) => alias.includes(bibleBookOf(c)));
    const songIds = new Set(chs.flatMap((c) => byChapter.get(c)!.map((s) => s.id)));
    const n = songIds.size;
    return {
      name, short: SHORT[name] || name, nt: i >= NT_START, count: n,
      heat: n === 0 ? 0 : n < 3 ? 1 : n < 10 ? 2 : n < 30 ? 3 : 4,
      chapters: chs.map((c) => ({ chapter: c, slug: refSlug(c), count: byChapter.get(c)!.length, n: c.slice(bibleBookOf(c).length).trim() })),
    };
  });
  const featured = feat.map((f) => ({ ...f, slug: byChapter.has(f.reference) ? refSlug(f.reference) : null, count: byChapter.get(f.reference)?.length ?? f.count }));
  return { books, total: chapters.length, chapters, featured };
}

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  return seo({
    title: "Christadelphian songs by Bible book and chapter | Praise Library",
    description: `Find Christadelphian hymns and songs by the Bible book and chapter they are based on: ${loaderData?.total ?? 0} chapters covered.`,
    path: "/bible/",
  });
}

export function shouldRevalidate({ currentUrl, nextUrl }: { currentUrl: URL; nextUrl: URL }) {
  return currentUrl.pathname !== nextUrl.pathname;
}

export default function Bible() {
  const { books, chapters, featured } = useLoaderData<typeof loader>();
  const [params, setParams] = useSearchParams();
  const hydrated = useHydrated();
  const selected = hydrated ? params.get("book") : null;
  const book = books.find((b) => b.name === selected) || null;
  const pick = (name: string) => {
    const p = new URLSearchParams(params);
    if (selected === name) p.delete("book"); else p.set("book", name);
    setParams(p, { replace: true, preventScrollReset: true });
    setTimeout(() => document.getElementById("bible-book")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <span aria-current="page">By Bible</span></nav>
      <h1>Songs by Bible book</h1>
      <Readings chapters={chapters} />
      {featured.length > 0 && (
        <section className="featured">
          <h2 className="label">Featured passages</h2>
          <ul className="featured-list">
            {featured.map((f) => (
              <li key={f.reference} className="card">
                <h3>{f.reference}</h3>
                {f.quote && <p className="quote">{f.quote}</p>}
                {f.slug ? <Link to={`/bible/${f.slug}`}>{f.count} song{f.count === 1 ? "" : "s"} on {f.reference} →</Link> : <span className="muted small">{f.count} songs</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="muted">Pick a book from the shelves. Darker spines have more songs.</p>
      {[false, true].map((nt) => (
        <section key={String(nt)} className="bshelf-wrap">
          <h2 className="label">{nt ? "New Testament" : "Old Testament"}</h2>
          <ul className="bshelf">
            {books.filter((b) => b.nt === nt).map((b, i) => (
              <li key={b.name}>
                <button type="button" className={`bspine h${b.heat} ${selected === b.name ? "picked" : ""}`} style={{ "--lift": `${((i * 7) % 5) * 7}px` } as React.CSSProperties}
                  onClick={() => pick(b.name)} aria-pressed={selected === b.name} disabled={!b.count}
                  aria-label={`${b.name}: ${b.count ? `${b.count} song${b.count > 1 ? "s" : ""}` : "no songs yet"}`}>
                  <span className="bspine-title">{b.short}</span>
                  {b.count > 0 && <span className="bspine-n">{b.count}</span>}
                </button>
              </li>
            ))}
          </ul>
          {book && book.nt === nt && <BookPanel key={book.name} book={book} />}
        </section>
      ))}
      <details className="allchapters">
        <summary>Every chapter with songs</summary>
        {books.filter((b) => b.chapters.length).map((b) => (
          <p key={b.name} className="chapters"><strong>{b.name}</strong>{" "}
            {b.chapters.map((c) => <Link key={c.slug} to={`/bible/${c.slug}`} className="chap">{c.n}<span className="chap-n">{c.count}</span></Link>)}
          </p>
        ))}
      </details>
    </>
  );
}

type BookData = ReturnType<typeof loader>["books"][number];

function BookPanel({ book }: { book: BookData }) {
  const [songs, setSongs] = useState<Card[] | null>(null);
  const [shown, setShown] = useState(40);
  useEffect(() => {
    const names = book.name === "Psalm" ? ["Psalm", "Psalms"] : [book.name];
    loadIndex().then((idx) => setSongs(!idx ? [] : idx.songs
      .filter((e) => e.r.split(",").some((x) => names.includes(bibleBookOf(x.trim()))))
      .sort((a, b) => a.t.localeCompare(b.t, "en", { numeric: true }))
      .map((e) => ({ id: e.i, slug: e.s, title: e.t, firstLine: e.f || null, label: e.l || null, color: e.k || null, image: e.a || null, playUrl: e.p || null, composers: e.n }))));
  }, [book.name]);
  return (
    <section id="bible-book" className="card bookpanel">
      <h2>{book.name}</h2>
      <p className="muted small">{book.count} song{book.count > 1 ? "s" : ""} · {book.chapters.length} chapter{book.chapters.length > 1 ? "s" : ""}</p>
      <p className="chapters">
        {book.chapters.map((c) => <Link key={c.slug} to={`/bible/${c.slug}`} className="chap" title={`${c.chapter}: ${c.count} song${c.count > 1 ? "s" : ""}`}>{c.n}<span className="chap-n">{c.count}</span></Link>)}
      </p>
      {songs === null ? <p className="muted small">Loading songs…</p> : (
        <>
          <ul className="songlist">{songs.slice(0, shown).map((c) => <SongRow key={c.id} s={c} />)}</ul>
          {shown < songs.length && <p><button type="button" className="btn" onClick={() => setShown(shown + 40)}>Show more ({shown} of {songs.length})</button></p>}
        </>
      )}
    </section>
  );
}
