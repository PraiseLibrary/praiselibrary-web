import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { rpc } from "../lib/supabase";
import { cleanLine } from "../lib/format";
import { loadIndex, searchLocal, type Hit, type Index } from "../lib/localSearch";
import { Art } from "./SongRow";
import { CONTACT } from "../config";
import { useDialogFocus } from "../lib/focus";

type Book = { key: string; title: string; short: string };

/**
 * Search: results come first from the index saved on the phone (instant, works with no signal),
 * then from the database search the Bubble site uses (spelling mistakes, synonyms such as "memorial"),
 * which replaces them when it answers. If the database is slow or unreachable, the phone's results stay.
 */
export function SearchPopup({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [index, setIndex] = useState<Index | null>(null);
  const [server, setServer] = useState<{ q: string; hits: Hit[] } | null>(null);
  const [pending, setPending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // Result links use `replace`: the song page takes the place of the ?search=1 step, so the popup closes
  // and Back returns to the page searched from. (Calling onClose here ran navigate(-1), which undid the link.)
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const box = useRef<HTMLDivElement>(null);
  useDialogFocus(true, box, { initial: "input" });

  useEffect(() => {
    input.current?.focus();
    loadIndex().then(setIndex);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    document.body.classList.add("noscroll");
    return () => { document.removeEventListener("keydown", onKey); document.body.classList.remove("noscroll"); };
  }, []);

  const term = q.trim();
  useEffect(() => {
    if (!term) { setServer(null); setPending(false); return; }
    const ac = new AbortController();
    setPending(true);
    const t = setTimeout(async () => {
      try {
        const hits = await rpc<Hit[]>("cm_search_songs_v3", { p_q: term, p_limit: "30" }, ac.signal);
        setServer({ q: term, hits });
      } catch { /* keep the phone's results */ }
      if (!ac.signal.aborted) setPending(false);
    }, 300);
    return () => { clearTimeout(t); ac.abort(); };
  }, [term]);

  const local = index && term ? searchLocal(index, term) : { hits: [] as Hit[], books: [] as Book[] };
  // Prefer the database's answer for this exact text once it has one, unless it found nothing the phone did.
  const useServer = server && server.q === term && (server.hits.length > 0 || local.hits.length === 0);
  const hits = useServer ? server!.hits : local.hits;
  const main = hits.filter((h) => !String(h.match_kind || "").startsWith("lyric"));
  const other = hits.filter((h) => String(h.match_kind || "").startsWith("lyric"));
  const nothing = term && hits.length === 0 && local.books.length === 0 && !pending && (index || server);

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
            aria-label="Search"
          />
          <button type="button" className="btn ghost" onClick={onClose}>Close</button>
        </div>
        {!term && <p className="muted small hint">Try a number (Green 141 or G141), a passage (Psalm 23) or a first line.</p>}
        {term && !index && !server && <p className="muted small hint">Searching…</p>}
        {local.books.length > 0 && (
          <ul className="list">
            {local.books.map((b) => (
              <li key={b.key}>
                <Link to={`/books/${b.key}`} replace className="hit">
                  <span className="hit-text"><span className="hit-title">{b.title}</span><span className="muted small">Book</span></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {hits.length > 0 && (
          <ul className="list" aria-live="polite">
            {main.map((h) => <HitRow key={h.id} h={h} onClose={onClose} />)}
            {other.length > 0 && <li className="divider">Other matches</li>}
            {other.map((h) => <HitRow key={h.id} h={h} onClose={onClose} />)}
          </ul>
        )}
        {nothing && (
          <p className="muted">
            No songs match. Try fewer words, or <Link to="/songs" replace>browse all songs</Link>. Something missing?{" "}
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
      <Link to={`/song/${h.slug}`} replace className="hit">
        <Art src={h.image_url} color={h.book_color} size={40} label={h.book_label} />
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
