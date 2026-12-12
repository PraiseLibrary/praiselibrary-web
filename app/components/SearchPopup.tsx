import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { rpc } from "../lib/supabase";
import { cleanLine } from "../lib/format";
import { Art } from "./SongRow";
import { CONTACT } from "../config";

type Hit = { id: number; title: string; slug: string; first_line: string | null; book_label: string | null; book_color: string | null; image_url: string | null; composers: string | null; match_kind: string | null };
type Coll = { kind: string; coll_key: string; title: string; subtitle: string | null; song_count: number };

/** Live search, using the same Supabase function as the Bubble site (book numbers, typos, passages). */
export function SearchPopup({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [colls, setColls] = useState<Coll[]>([]);
  const [error, setError] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.classList.add("noscroll");
    return () => { document.removeEventListener("keydown", onKey); document.body.classList.remove("noscroll"); };
  }, [onClose]);

  useEffect(() => {
    const term = q.trim();
    if (!term) { setHits(null); setColls([]); return; }
    const ac = new AbortController();
    const t = setTimeout(async () => {
      try {
        const [songs, books] = await Promise.all([
          rpc<Hit[]>("cm_search_songs_v3", { p_q: term, p_limit: "30" }, ac.signal),
          rpc<Coll[]>("cm_search_collections", { p_q: term, p_limit: "4" }, ac.signal).catch(() => [] as Coll[]),
        ]);
        setHits(songs); setColls(books.filter((c) => c.kind === "book")); setError(false);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError(true);
      }
    }, 180);
    return () => { clearTimeout(t); ac.abort(); };
  }, [q]);

  const main = (hits || []).filter((h) => !String(h.match_kind || "").startsWith("lyric"));
  const other = (hits || []).filter((h) => String(h.match_kind || "").startsWith("lyric"));

  return (
    <div className="pop-bg" onClick={onClose}>
      <div className="pop" role="dialog" aria-modal="true" aria-label="Search the library" onClick={(e) => e.stopPropagation()}>
        <div className="pop-head">
          <input
            ref={input}
            className="input"
            type="search"
            enterKeyHint="search"
            placeholder="Search title, first line, number (Green 141), composer or passage"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search"
          />
          <button type="button" className="btn ghost" onClick={onClose}>Close</button>
        </div>
        {!q.trim() && <p className="muted small hint">Try a number (Green 141 or G141), a passage (Psalm 23) or a first line.</p>}
        {error && <p className="muted">Search isn't responding. Check your connection and try again.</p>}
        {colls.length > 0 && (
          <ul className="list">
            {colls.map((c) => (
              <li key={c.coll_key}>
                <Link to={`/books/${c.coll_key}`} onClick={onClose} className="hit">
                  <span className="hit-title">{c.title}</span>
                  <span className="muted small">Book · {c.song_count} songs</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {hits && (
          <ul className="list">
            {main.map((h) => <HitRow key={h.id} h={h} onClose={onClose} />)}
            {other.length > 0 && <li className="divider">Other matches</li>}
            {other.map((h) => <HitRow key={h.id} h={h} onClose={onClose} />)}
          </ul>
        )}
        {hits && hits.length === 0 && (
          <p className="muted">
            No songs match. Try fewer words, or <Link to="/songs" onClick={onClose}>browse all songs</Link>. Something missing?{" "}
            <a href={`mailto:${CONTACT}?subject=Missing%20song`}>Tell us</a>.
          </p>
        )}
      </div>
    </div>
  );
}

function HitRow({ h, onClose }: { h: Hit; onClose: () => void }) {
  const line = cleanLine(h.first_line);
  return (
    <li>
      <Link to={`/song/${h.slug}`} onClick={onClose} className="hit">
        <Art src={h.image_url} color={h.book_color} size={40} />
        <span className="hit-text">
          <span className="hit-title">{h.title}</span>
          <span className="muted small">
            {[line && line.toLowerCase() !== h.title.toLowerCase() ? line : null, h.book_label].filter(Boolean).join(" · ")}
          </span>
        </span>
      </Link>
    </li>
  );
}
