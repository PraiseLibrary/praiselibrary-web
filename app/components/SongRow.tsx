import { useState } from "react";
import { Link } from "react-router";
import type { Card } from "../data/types";
import { cleanLine } from "../lib/format";
import { playItem } from "../lib/play";

/** Square artwork tile: the song's image, or the book colour with a note (also if the image fails). */
export function Art({ src, color, size = 48 }: { src?: string | null; color?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size };
  return src && !failed ? (
    <img className="art" src={src} alt="" width={size} height={size} style={box} loading="lazy" decoding="async" onError={() => setFailed(true)} />
  ) : (
    <span className="art art-empty" style={{ ...box, background: color || undefined }} aria-hidden="true">♪</span>
  );
}

/** One song in a list: artwork, title, first line, book label, and a play button when playable. */
export function SongRow({ s, number }: { s: Card; number?: number | null }) {
  const showLine = s.firstLine && cleanLine(s.firstLine).toLowerCase() !== s.title.toLowerCase();
  return (
    <li className="songrow">
      {number != null && <span className="num">{number}</span>}
      <Art src={s.image} color={s.color} />
      <Link to={`/song/${s.slug}`} className="songrow-text">
        <span className="songrow-title">{s.title}</span>
        <span className="songrow-sub">
          {showLine && <span className="fl">{cleanLine(s.firstLine)}</span>}
          {s.label && number == null && <span className="lbl">{s.label}</span>}
        </span>
      </Link>
      {s.playUrl && (
        <button
          type="button"
          className="iconbtn"
          aria-label={`Play ${s.title}`}
          onClick={() => playItem({ songId: s.id, slug: s.slug, title: s.title, composers: s.composers, label: s.label, url: s.playUrl! })}
        >
          <PlayIcon />
        </button>
      )}
    </li>
  );
}

export function PlayIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 4v16l13-8z" fill="currentColor" />
    </svg>
  );
}
