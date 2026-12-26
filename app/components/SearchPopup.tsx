import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { cleanLine } from "../lib/format";
import type { Hit } from "../lib/localSearch";
import { useSongSearch } from "../lib/useSongSearch";
import { Art } from "./SongRow";
import { CONTACT } from "../config";
import { useDialogFocus } from "../lib/focus";

/**
 * Search: results come first from the index saved on the phone (instant, works with no signal),
 * then from the database search the Bubble site uses (spelling mistakes, synonyms such as "memorial"),
 * which replaces them when it answers. If the database is slow or unreachable, the phone's results stay.
 */
export function SearchPopup({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  // Result links use `replace`: the song page takes the place of the ?search=1 step, so the popup closes
  // and Back returns to the page searched from. (Calling onClose here ran navigate(-1), which undid the link.)
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const box = useRef<HTMLDivElement>(null);
  useDialogFocus(true, box, { initial: "input" });
  const r = useSongSearch(q);
  const navigate = useNavigate();
  // The results page takes the place of the ?search=1 step, like the result links do.
  const showAll = () => { if (r.term) navigate(`/search/?q=${encodeURIComponent(r.term)}`, { replace: true }); };

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    document.body.classList.add("noscroll");
    return () => { document.removeEventListener("keydown", onKey); document.body.classList.remove("noscroll"); };
  }, []);

  return (
    <div className="pop-bg" onClick={onClose}>
      <div ref={box} className="pop" role="dialog" aria-modal="true" aria-label="Search the library" onClick={(e) => e.stopPropagation()}>
        <div className="pop-head">
          <input
            ref={input}
            className="input"
            type="search"
            enterKeyHint="search"
            placeholder="Search title, first line, number (Green 141), composer or passage"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); showAll(); } }}
            aria-label="Search"
          />
          <button type="button" className="btn ghost" onClick={onClose}>Close</button>
        </div>
        {!r.term && <p className="muted small hint">Try a number (Green 141 or G141), a passage (Psalm 23) or a first line.</p>}
        <SearchResults r={r} replace onMore={showAll} />
      </div>
    </div>
  );
}

/** The results list, shared by the pop-up, the big search bar on Home and the results page (`full`). */
export function SearchResults({ r, replace, limit, onMore, full }: { r: ReturnType<typeof useSongSearch>; replace?: boolean; limit?: number; onMore?: () => void; full?: boolean }) {
  const main = limit ? r.main.slice(0, limit) : r.main;
  const other = limit ? r.other.slice(0, Math.max(0, limit - main.length)) : r.other;
  const hidden = r.hits.length - main.length - other.length;
  return (
    <>
        {r.searching && <p className="muted small hint">Searching…</p>}
        {r.books.length > 0 && (
          <ul className="list">
            {r.books.map((b) => (
              <li key={b.key}>
                <Link to={`/books/${b.key}`} replace={replace} className="hit">
                  <span className="hit-text"><span className="hit-title">{b.title}</span><span className="muted small">Book</span></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {r.hits.length > 0 && (
          <ul className="list" aria-live={full ? undefined : "polite"}>
            {main.map((h) => <HitRow key={h.id} h={h} replace={replace} />)}
            {other.length > 0 && <li className="divider">Other matches</li>}
            {other.map((h) => <HitRow key={h.id} h={h} replace={replace} />)}
          </ul>
        )}
        {(hidden > 0 || r.capped) && onMore && <p className="small"><button type="button" className="linkbtn" onClick={onMore}>See all results</button></p>}
        {r.nothing && (
          <p className="muted">
            No songs match. Try fewer words, or <Link to="/songs" replace={replace}>browse all songs</Link>. Something missing?{" "}
            <a href={`mailto:${CONTACT}?subject=Missing%20song`}>Tell us</a>.
          </p>
        )}
    </>
  );
}

function HitRow({ h, replace }: { h: Hit; replace?: boolean }) {
  const line = cleanLine(h.first_line);
  return (
    <li>
      <Link to={`/song/${h.slug}`} replace={replace} className="hit">
        <Art src={h.image_url} color={h.book_color} size={40} label={h.book_label} />
        <span className="hit-text">
          <span className="hit-title">{h.title}</span>
          <span className="muted small">
            {[line && line.toLowerCase() !== h.title.toLowerCase() ? line : null, h.book_label?.replace("#", "")].filter(Boolean).join(" · ")}
          </span>
        </span>
      </Link>
    </li>
  );
}
