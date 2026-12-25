import { useEffect, useState } from "react";
import { Link } from "react-router";
import { bibleBookOf, chapterOf, refSlug } from "../lib/format";
import { entryToCard, loadIndex } from "../lib/localSearch";
import { SongRow } from "./SongRow";
import type { Card } from "../data/types";

/** One book on the By Bible page: a "jump to chapter" row, then its songs under a heading per chapter. */

export type BookChapter = { chapter: string; slug: string; count: number; n: string };
type Item = { card: Card; chapters: string[]; verses: Record<string, string[]> };
type Props = { name: string; count: number; chapters: BookChapter[] };

/** "Hebrews 2:14" -> "14", "Isaiah 52:13-53:12" -> "52:13–53:12", "Hebrews 4" -> "" */
function versesOf(ref: string): string {
  const v = ref.split(":").slice(1);
  if (!v.length) return "";
  const range = v.join(":").replace("-", "–");
  return range.includes(":") ? `${ref.match(/(\d+):/)![1]}:${range}` : range;
}

/** The note under a song: which verses of this chapter it draws on, and its other chapters in this book. */
function noteFor(item: Item, c: BookChapter): string {
  const verses = item.verses[c.chapter] || [];
  const several = verses.length > 1 || /–/.test(verses[0] || "");
  const others = item.chapters.filter((x) => x !== c.chapter).map((x) => x.match(/\s(\d+)$/)?.[1]).filter(Boolean);
  return [
    verses.length ? `${several ? "vv." : "v."} ${verses.join(", ")}` : "",
    others.length ? `also in ch. ${others.join(", ")}` : "",
  ].filter(Boolean).join(" · ");
}

const idOf = (c: BookChapter) => `ch-${c.slug}`;

function jumpTo(c: BookChapter) {
  const section = document.getElementById(idOf(c));
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  section?.querySelector("h3")?.focus({ preventScroll: true });
  section?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
}

export function BookPanel({ book }: { book: Props }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const names = book.name === "Psalm" ? ["Psalm", "Psalms"] : book.name === "Song of Solomon" ? ["Song of Solomon", "Song of Songs"] : [book.name];
    loadIndex().then((idx) => {
      if (!idx) { setFailed(true); return; }
      const found: Item[] = [];
      for (const e of idx.songs) {
        const refs = e.r.split(",").map((x) => x.trim()).filter((x) => x && names.includes(bibleBookOf(x)));
        if (!refs.length) continue;
        const verses: Record<string, string[]> = {};
        for (const ref of refs) {
          const list = (verses[chapterOf(ref)] ??= []);
          const v = versesOf(ref);
          if (v && !list.includes(v)) list.push(v);
        }
        found.push({ card: entryToCard(e), chapters: Object.keys(verses).sort((a, b) => a.localeCompare(b, "en", { numeric: true })), verses });
      }
      setItems(found.sort((a, b) => a.card.title.localeCompare(b.card.title, "en", { numeric: true })));
    });
  }, [book.name]);

  const numbered = book.chapters.filter((c) => c.n).length;
  const songs = `${book.count} song${book.count === 1 ? "" : "s"}`;
  return (
    <section id="bible-book" className="card bookpanel">
      <h2>{book.name}</h2>
      <p className="muted small">{numbered ? `${songs} across ${numbered} chapter${numbered === 1 ? "" : "s"}` : songs}</p>
      {book.chapters.length > 1 && (
        <nav className="jump" aria-label={`Jump to a chapter of ${book.name}`}>
          <span className="label">Jump to chapter</span>
          {book.chapters.map((c) => (
            <button key={c.slug} type="button" className="jump-btn" aria-label={c.n ? c.chapter : `${c.chapter}, whole book`} onClick={() => jumpTo(c)}>{c.n || "Whole book"}</button>
          ))}
        </nav>
      )}
      {failed && <p className="muted small">The song list couldn’t load. Open a chapter below, or try again when you’re online.</p>}
      {book.chapters.map((c) => (
        <section key={c.slug} id={idOf(c)} className="chsec">
          <div className="chsec-head">
            <h3 tabIndex={-1}><Link to={`/bible/${c.slug}`}>{c.n ? c.chapter : `${c.chapter} (whole book)`}</Link></h3>
            <span className="chsec-n">{c.count} song{c.count === 1 ? "" : "s"}</span>
          </div>
          {items ? (
            <ul className="songlist">
              {items.filter((i) => i.chapters.includes(c.chapter)).map((i) => <SongRow key={i.card.id} s={i.card} note={noteFor(i, c)} />)}
            </ul>
          ) : !failed && <p className="muted small">Loading songs…</p>}
        </section>
      ))}
    </section>
  );
}
