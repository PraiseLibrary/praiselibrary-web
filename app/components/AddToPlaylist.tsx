import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { addItem, createList, storageBlocked, useLists, type PItem } from "../lib/playlists";
import { useDialogFocus } from "../lib/focus";

export const PLAYLIST_NOTICE =
  "Playlists are saved in this browser only, until accounts arrive. They last at least for this visit, but clearing your browser data, private browsing or another device won't have them.";

/** "+ Playlist" button with a small popup: pick a playlist or make a new one. */
export function AddToPlaylist({ item, label = "Playlist", compact = false, what }: { item: PItem; label?: string; compact?: boolean; what: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={compact ? "iconbtn ghost" : "btn ghost"} aria-label={`Add ${what} to a playlist`} onClick={() => setOpen(true)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        {!compact && label}
      </button>
      {open && <AddPopup item={item} what={what} onClose={() => setOpen(false)} />}
    </>
  );
}

function AddPopup({ item, what, onClose }: { item: PItem; what: string; onClose: () => void }) {
  const lists = useLists();
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useDialogFocus(true, box);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, []);
  const add = (id: string, n: string) => setMsg(addItem(id, item) ? `Added to “${n}”.` : `Already in “${n}”.`);
  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const l = createList(name);
    add(l.id, l.n);
    setName("");
  };
  return (
    <div className="pop-bg" onClick={onClose}>
      <div className="pop small-pop" role="dialog" aria-modal="true" aria-label="Add to a playlist" ref={box} onClick={(e) => e.stopPropagation()}>
        <p className="label">Add to a playlist</p>
        <p className="muted small">Adding {what}.</p>
        <p className="notice small">{storageBlocked ? "This browser is blocking storage, so playlists will be lost when you close or refresh the page." : PLAYLIST_NOTICE}</p>
        {lists.length > 0 && (
          <ul className="list">
            {lists.map((l) => (
              <li key={l.id}>
                <button type="button" className="hit hitbtn" onClick={() => add(l.id, l.n)}>
                  <span className="hit-title">{l.n}</span>
                  <span className="muted small">{l.s.length} song{l.s.length === 1 ? "" : "s"}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <form className="goto" onSubmit={create}>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="New playlist name" aria-label="New playlist name" />
          <button className="btn" type="submit">Create and add</button>
        </form>
        {msg && <p role="status" className="small">{msg} <Link to="/playlists" onClick={onClose}>Open Playlists</Link></p>}
        <p><button type="button" className="btn ghost" onClick={onClose}>Done</button></p>
      </div>
    </div>
  );
}
