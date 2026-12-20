import { useMemo, useState } from "react";
import { Link, useLoaderData, useSearchParams } from "react-router";
import { db, shelf, toCard } from "../data/db.server";
import { seo } from "../lib/seo";
import { CANON, TYPE_LABEL, bibleBookOf } from "../lib/format";
import { SongRow } from "../components/SongRow";
import { useHydrated } from "../lib/hydrated";

export function loader() {
  const { songs } = db();
  const cards = [...songs]
    .sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true }))
    .map((s) => ({
      ...toCard(s),
      b: s.books.map((e) => e.bookKey),
      t: s.themes,
      r: [...new Set(s.refs.map(bibleBookOf))],
      y: [...new Set(s.resources.map((x) => TYPE_LABEL[x.type] || x.type))],
    }));
  const count = (pick: (c: (typeof cards)[number]) => string[]) => {
    const m = new Map<string, number>();
    for (const c of cards) for (const v of pick(c)) m.set(v, (m.get(v) || 0) + 1);
    return m;
  };
  const themes = [...count((c) => c.t)].sort((a, b) => a[0].localeCompare(b[0]));
  const bibleCounts = count((c) => c.r);
  const bible = [...bibleCounts].sort((a, b) => (CANON.indexOf(a[0]) + 1000) % 1000 - (CANON.indexOf(b[0]) + 1000) % 1000);
  const typeOrder = Object.values(TYPE_LABEL);
  const rank = (t: string) => { const i = typeOrder.indexOf(t); return i < 0 ? 99 : i; };
  const types = [...count((c) => c.y)].sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]));
  return { cards, books: shelf().map((b) => ({ key: b.key, short: b.short })), themes, bible, types };
}

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  const n = loaderData?.cards.length ?? 0;
  return seo({
    title: "All Christadelphian songs A–Z | Praise Library",
    description: `An A–Z list of all ${n} songs and hymns in Praise Library, from the Green Hymn Book and the Purple, Orange and Blue Worship Books. Filter by book, theme, Bible book or resource type.`,
    path: "/songs/",
  });
}

// Filters live in the address (?book=green&theme=Prayer…), so a filtered list can be shared and Back works.
// The page data never changes with them, so don't reload it.
export function shouldRevalidate({ currentUrl, nextUrl }: { currentUrl: URL; nextUrl: URL }) {
  return currentUrl.pathname !== nextUrl.pathname;
}

const PAGE = 120;

export default function Songs() {
  const { cards, books, themes, bible, types } = useLoaderData<typeof loader>();
  const [urlParams, setParams] = useSearchParams();
  // Pre-rendered HTML has no filters; apply the address's filters once the page is running.
  const params = useHydrated() ? urlParams : new URLSearchParams();
  const [shown, setShown] = useState(PAGE);
  const f = {
    book: params.get("book") || "", theme: params.get("theme") || "", bible: params.get("bible") || "",
    type: params.get("type") || "", q: params.get("q") || "", play: params.get("play") === "1",
  };
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    setParams(p, { replace: true, preventScrollReset: true });
    setShown(PAGE);
  };
  const list = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return cards.filter((c) =>
      (!f.book || c.b.includes(f.book)) && (!f.theme || c.t.includes(f.theme)) && (!f.bible || c.r.includes(f.bible)) &&
      (!f.type || c.y.includes(f.type)) && (!f.play || !!c.playUrl) &&
      (!q || `${c.title} ${c.firstLine ?? ""} ${c.composers} ${c.label ?? ""}`.toLowerCase().includes(q)));
  }, [cards, f.book, f.theme, f.bible, f.type, f.q, f.play]);
  const active = !!(f.book || f.theme || f.bible || f.type || f.q || f.play);

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <span aria-current="page">All songs</span></nav>
      <h1>All songs A–Z</h1>
      <div className="filters">
        <input className="input" type="search" placeholder="Filter by title, first line or composer" value={f.q} onChange={(e) => set("q", e.target.value)} aria-label="Filter songs" />
        <div className="pills" role="group" aria-label="Book">
          <button type="button" className={`pill ${f.book === "" ? "on" : ""}`} onClick={() => set("book", "")}>All books</button>
          {books.map((b) => (
            <button key={b.key} type="button" className={`pill ${f.book === b.key ? "on" : ""}`} aria-pressed={f.book === b.key} onClick={() => set("book", f.book === b.key ? "" : b.key)}>{b.short}</button>
          ))}
        </div>
        <div className="selects">
          <Select label="Theme" value={f.theme} options={themes} onChange={(v) => set("theme", v)} />
          <Select label="Bible book" value={f.bible} options={bible} onChange={(v) => set("bible", v)} />
          <Select label="Resources" value={f.type} options={types} onChange={(v) => set("type", v)} />
          <label className="check"><input type="checkbox" checked={f.play} onChange={(e) => set("play", e.target.checked ? "1" : "")} /> Playable here</label>
        </div>
      </div>
      <p className="muted small" role="status">
        {list.length} song{list.length === 1 ? "" : "s"}
        {active && <> · <button type="button" className="linkbtn" onClick={() => { setParams(new URLSearchParams(), { replace: true, preventScrollReset: true }); setShown(PAGE); }}>Clear filters</button></>}
      </p>
      <ul className="songlist">{list.slice(0, shown).map((c) => <SongRow key={c.id} s={c} />)}</ul>
      {list.length === 0 && <p className="muted">No songs match. Try clearing a filter.</p>}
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

function Select({ label, value, options, onChange }: { label: string; value: string; options: [string, number][]; onChange: (v: string) => void }) {
  return (
    <label className="sel">
      <span className="small muted">{label}</span>
      <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Any</option>
        {options.map(([v, n]) => <option key={v} value={v}>{v} ({n})</option>)}
      </select>
    </label>
  );
}
