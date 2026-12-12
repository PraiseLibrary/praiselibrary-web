import { useMemo, useState } from "react";
import { Link, useLoaderData } from "react-router";
import { db, shelf, toCard } from "../data/db.server";
import { seo } from "../lib/seo";
import { SongRow } from "../components/SongRow";

export function loader() {
  const { songs } = db();
  const cards = [...songs]
    .sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true }))
    .map((s) => ({ ...toCard(s), books: s.books.map((e) => e.bookKey) }));
  return { cards, books: shelf().map((b) => ({ key: b.key, short: b.short })) };
}

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  const n = loaderData?.cards.length ?? 0;
  return seo({
    title: "All Christadelphian songs A–Z | Praise Library",
    description: `An A–Z list of all ${n} songs and hymns in Praise Library, from the Green Hymn Book and the Purple, Orange and Blue Worship Books.`,
    path: "/songs/",
  });
}

const PAGE = 120;

export default function Songs() {
  const { cards, books } = useLoaderData<typeof loader>();
  const [book, setBook] = useState("");
  const [filter, setFilter] = useState("");
  const [shown, setShown] = useState(PAGE);
  const list = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return cards.filter((c) => (!book || c.books.includes(book)) && (!f || `${c.title} ${c.firstLine ?? ""} ${c.composers}`.toLowerCase().includes(f)));
  }, [cards, book, filter]);
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <span aria-current="page">All songs</span></nav>
      <h1>All songs A–Z</h1>
      <div className="filters">
        <input className="input" type="search" placeholder="Filter by title, first line or composer" value={filter} onChange={(e) => { setFilter(e.target.value); setShown(PAGE); }} aria-label="Filter songs" />
        <div className="pills" role="group" aria-label="Book">
          <button type="button" className={`pill ${book === "" ? "on" : ""}`} onClick={() => setBook("")}>All books</button>
          {books.map((b) => (
            <button key={b.key} type="button" className={`pill ${book === b.key ? "on" : ""}`} onClick={() => { setBook(b.key); setShown(PAGE); }}>{b.short}</button>
          ))}
        </div>
      </div>
      <p className="muted small" role="status">{list.length} songs</p>
      <ul className="songlist">{list.slice(0, shown).map((c) => <SongRow key={c.id} s={c} />)}</ul>
      {shown < list.length && (
        <p><button type="button" className="btn" onClick={() => setShown(shown + PAGE)}>Show more ({Math.min(shown, list.length)} of {list.length} shown)</button></p>
      )}
      {/* Full list for search engines and visitors without JavaScript: every song stays linked in the page. */}
      <noscript>
        <ul className="plainlist">{cards.slice(shown).map((c) => <li key={c.id}><a href={`${import.meta.env.BASE_URL}song/${c.slug}/`}>{c.title}</a></li>)}</ul>
      </noscript>
    </>
  );
}
