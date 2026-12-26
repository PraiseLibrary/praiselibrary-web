// Full search results: Enter in any search box, or "See all results", opens /search/?q=...
// Every match is listed, using the same search as the boxes (typos, synonyms, passages, lyrics).
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { SearchResults } from "../components/SearchPopup";
import { useHydrated } from "../lib/hydrated";
import { seo } from "../lib/seo";
import { useSongSearch } from "../lib/useSongSearch";
import { NOINDEX } from "../site";

export function meta() {
  const tags = seo({ title: "Search | Praise Library", description: "Search the songs and hymns in Praise Library.", path: "/search/" });
  // A results page has nothing of its own for search engines.
  return NOINDEX ? tags : [...tags, { name: "robots", content: "noindex" }];
}

export default function Search() {
  const [params, setParams] = useSearchParams();
  const hydrated = useHydrated();
  const urlQ = hydrated ? params.get("q") || "" : "";
  const [q, setQ] = useState(urlQ);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const r = useSongSearch(q, true);

  // Follow the address (first load, Back, or a new search from elsewhere).
  useEffect(() => { clearTimeout(timer.current); setQ(urlQ); }, [urlQ]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Keep the search in the address, so Back from a song returns to these results.
  const save = (v: string) => setParams(v.trim() ? { q: v } : {}, { replace: true, preventScrollReset: true });
  const change = (v: string) => {
    setQ(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(v), 300);
  };
  const n = r.hits.length;

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <span aria-current="page">Search</span></nav>
      <h1>Search results</h1>
      <form className="hs" role="search" onSubmit={(e) => { e.preventDefault(); clearTimeout(timer.current); save(q); (document.activeElement as HTMLElement | null)?.blur(); }}>
        <div className="hs-field">
          <input type="search" enterKeyHint="search" autoComplete="off" aria-label="Search songs" placeholder="Search songs" value={q} onChange={(e) => change(e.target.value)} />
          {q && <button type="button" className="hs-clear" onClick={() => { setQ(""); save(""); }}>Clear<span className="vh"> search</span></button>}
        </div>
      </form>
      {r.term && (
        <>
          <p className="muted small" role="status">{n} song{n === 1 ? "" : "s"}{r.pending ? " so far, still searching…" : ""}</p>
          <SearchResults r={r} full />
        </>
      )}
      {hydrated && !r.term && <p className="muted">Type a title, first line, number (Green 141), composer or passage.</p>}
    </>
  );
}
