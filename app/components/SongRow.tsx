import { useState, useEffect, useRef } from "react";
import { Link } from "react-router";
import type { Card } from "../data/types";
import { cleanLine } from "../lib/format";
import { Mark } from "./Logo";
import { SourceIcons } from "./SourceIcon";
import { playItem } from "../lib/play";

/** Square artwork tile: the song's image, or the book colour with a note (also if the image fails). */
export function Art({ src, color, size = 56, label }: { src?: string | null; color?: string | null; size?: number; label?: string | null }) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // A picture can fail before the page's code is running, so onError never fires: check once on start.
  useEffect(() => { const i = img.current; if (i && i.complete && i.naturalWidth === 0) setFailed(true); }, [src]);
  const box = { width: size, height: size };
  const num = (label || "").match(/#\s*(\d+)\s*$/)?.[1];
  return src && !failed ? (
    <img ref={img} className="art" src={src} alt="" width={size} height={size} style={box} loading="lazy" decoding="async" onError={() => setFailed(true)} />
  ) : (
    <span className={`art art-empty ${num ? "art-num" : ""}`} style={{ ...box, background: color || undefined, fontSize: num ? Math.round(size * (num.length > 2 ? 0.36 : 0.44)) : undefined }} aria-hidden="true">{num || (color ? "♪" : <Mark size={Math.round(size * 0.66)} className="reversed" />)}</span>
  );
}

/** One song in a list: artwork, title, first line, book label, and a play button when playable. */
export function SongRow({ s, number, note }: { s: Card; number?: number | null; note?: string }) {
  const showLine = s.firstLine && cleanLine(s.firstLine).toLowerCase() !== s.title.toLowerCase();
  return (
    <li className={`songrow${number != null ? " numbered" : ""}`}>
      {number != null && <span className="num">{number}</span>}
      <Art src={s.image} color={s.color} label={s.label} />
      <Link to={`/song/${s.slug}`} className="songrow-text">
        <span className="songrow-title">{s.title}</span>
        <span className="songrow-sub">
          {showLine && <span className="fl">{cleanLine(s.firstLine)}</span>}
          {((s.label && number == null) || !!s.sources?.length) && (
            <span className="rowmeta">{s.label && number == null && <span className="lbl">{s.label.replace("#", "")}</span>}<SourceIcons keys={s.sources} /></span>
          )}
          {note && <span className="rownote">{note}</span>}
        </span>
      </Link>
      {s.playUrl && (
        <button
          type="button"
          className="iconbtn outline"
          aria-label={`Play ${s.title}`}
          data-warm={s.playUrl}
          onClick={() => playItem({ songId: s.id, slug: s.slug, title: s.title, composers: s.composers, label: s.label, url: s.playUrl! })}
        >
          <PlayIcon />
        </button>
      )}
    </li>
  );
}

export function PlayIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 4.5v15l13-7.5z" fill="currentColor" />
    </svg>
  );
}
