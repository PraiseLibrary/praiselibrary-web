import { useEffect, useMemo, useState } from "react";
import { Link, useLoaderData, useSearchParams } from "react-router";
import { db, shelf, toCard } from "../data/db.server";
import { seo } from "../lib/seo";
import { CANON, TYPE_LABEL, bibleBookOf, chapterOf, chapterOrder } from "../lib/format";
import { applyFilters, readFilters, writeFilters, type FilterState, type Row } from "../lib/filters";
import { useHydrated } from "../lib/hydrated";
import { NOINDEX } from "../site";
import { SongRow } from "../components/SongRow";
import { LayoutA, LayoutB, LayoutC, type Opt } from "../components/Filters";

export function loader() {
  const { songs } = db();
  const books = shelf();
  const bookIdx = new Map(books.map((b, i) => [b.key, i]));
  const rows: Row[] = [...songs]
    .sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true }))
    .map((s) => {
      const first = s.books[0];
      return {
        ...toCard(s),
        b: s.books.map((e) => e.bookKey),
        t: s.themes,
        r: [...new Set(s.refs.map(bibleBookOf))],
        c: [...new Set(s.refs.map(chapterOf))],
        y: [...new Set(s.resources.map((x) => TYPE_LABEL[x.type] || x.type))],
        o: first ? (bookIdx.get(first.bookKey) ?? 9) * 10000 + (first.number ?? 9999) : 1e9,
      };
    });
  const count = (pick: (r: Row) => string[]) => {
    const m = new Map<string, number>();
    for (const r of rows) for (const v of pick(r)) m.set(v, (m.get(v) || 0) + 1);
    return [...m];
  };
  const typeOrder = Object.values(TYPE_LABEL);
  const rank = (t: string) => { const i = typeOrder.indexOf(t); return i < 0 ? 99 : i; };
  const canon = (b: string) => { const i = CANON.indexOf(b); return i < 0 ? 999 : i; };
  const opts = {
    book: books.map((b) => [b.key, b.count, b.title] as Opt),
    theme: count((r) => r.t).sort((a, b) => a[0].localeCompare(b[0])) as Opt[],
    bible: count((r) => r.r).sort((a, b) => canon(a[0]) - canon(b[0])) as Opt[],
    ch: count((r) => r.c).sort((a, b) => { const x = chapterOrder(a[0]), y = chapterOrder(b[0]); return x[0] - y[0] || x[1] - y[1]; }) as Opt[],
    type: count((r) => r.y).sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0])) as Opt[],
  };
  return { rows, opts, books: books.map((b) => ({ key: b.key, short: b.short })) };
}

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  const n = loaderData?.rows.length ?? 0;
  return seo({
    title: "All Christadelphian songs A–Z | Praise Library",
    description: `An A–Z list of all ${n} songs and hymns in Praise Library, from the Green Hymn Book and the Purple, Orange and Blue Worship Books. Filter by book, theme, Bible book and chapter, or resource type.`,
    path: "/songs/",
  });
}

// Filters live in the address; the page data never changes with them, so don't reload it.
export function shouldRevalidate({ currentUrl, nextUrl }: { currentUrl: URL; nextUrl: URL }) {
  return currentUrl.pathname !== nextUrl.pathname;
}

const PAGE = 120;
type Layout = "a" | "b" | "c";

export default function Songs() {
  const { rows, opts, books } = useLoaderData<typeof loader>();
  const [urlParams, setParams] = useSearchParams();
  const hydrated = useHydrated();
  // Pre-rendered HTML has no filters; apply the address's filters once the page is running.
  const params = hydrated ? urlParams : new URLSearchParams();
  const f = readFilters(params);
  const [shown, setShown] = useState(PAGE);
  const set = (next: FilterState) => { setParams(writeFilters(next, urlParams), { replace: true, preventScrollReset: true }); setShown(PAGE); };
  const list = useMemo(() => applyFilters(rows, f), [rows, params.toString()]); // eslint-disable-line react-hooks/exhaustive-deps

  // Preview only: try the three filter layouts (?layout=a|b|c, remembered in this browser).
  const [layout, setLayout] = useState<Layout>("a");
  useEffect(() => {
    const fromUrl = urlParams.get("layout") as Layout | null;
    let saved: Layout | null = null;
    try { saved = localStorage.getItem("pl_filter_layout") as Layout | null; } catch {}
    const l = fromUrl && "abc".includes(fromUrl) ? fromUrl : saved && "abc".includes(saved) ? saved : "a";
    setLayout(l);
    try { localStorage.setItem("pl_filter_layout", l); } catch {}
  }, [urlParams]);
  const pickLayout = (l: Layout) => { const p = new URLSearchParams(urlParams); p.set("layout", l); setParams(p, { replace: true, preventScrollReset: true }); };

  const props = { f, opts, books, count: list.length, set };
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <span aria-current="page">All songs</span></nav>
      <h1>All songs</h1>
      {NOINDEX && hydrated && (
        <p className="layoutpick small" role="group" aria-label="Preview: filter layout">
          Preview, filter layout:{" "}
          {(["a", "b", "c"] as Layout[]).map((l) => (
            <button key={l} type="button" className={`pill ${layout === l ? "on" : ""}`} onClick={() => pickLayout(l)}>
              {l === "a" ? "A · Slide-in panel" : l === "b" ? "B · Pill bar" : "C · Inline bar"}
            </button>
          ))}
        </p>
      )}
      <input className="input wide" type="search" placeholder="Filter by title, first line or composer" value={f.q} onChange={(e) => set({ ...f, q: e.target.value })} aria-label="Filter songs by text" />
      {layout === "a" ? <LayoutA {...props} /> : layout === "b" ? <LayoutB {...props} /> : <LayoutC {...props} />}
      <p className="muted small" role="status">{list.length} song{list.length === 1 ? "" : "s"}</p>
      <ul className={`songlist ${f.view === "grid" ? "grid" : ""}`}>
        {list.slice(0, shown).map((c) => <SongRow key={c.id} s={c} />)}
      </ul>
      {list.length === 0 && <p className="muted">No songs match. Try removing a filter.</p>}
      {shown < list.length && (
        <p><button type="button" className="btn" onClick={() => setShown(shown + PAGE)}>Show more ({Math.min(shown, list.length)} of {list.length} shown)</button></p>
      )}
      {/* Full list for search engines and visitors without JavaScript: every song stays linked in the page. */}
      <noscript>
        <ul className="plainlist">{rows.slice(shown).map((c) => <li key={c.id}><a href={`${import.meta.env.BASE_URL}song/${c.slug}/`}>{c.title}</a></li>)}</ul>
      </noscript>
    </>
  );
}
