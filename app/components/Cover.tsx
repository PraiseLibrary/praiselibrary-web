import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { Card } from "../data/types";
import { cleanLine } from "../lib/format";
import { playItem } from "../lib/play";
import { PlayIcon } from "./SongRow";

/** "Green #141" → { book: "Green", num: "141" }. */
export function splitLabel(label?: string | null) {
  const m = (label || "").match(/^(.*?)\s*#\s*(\d+)\s*$/);
  return m ? { book: m[1], num: m[2] } : { book: label || "", num: "" };
}

/** Square song artwork. Songs without a picture get a cover in their book's colour with the song
 *  number set large, so a row of tiles still reads as a set of hymn books rather than blanks. */
export function Cover({ s, size, eager }: { s: Card; size?: number; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => { const i = img.current; if (i && i.complete && i.naturalWidth === 0) setFailed(true); }, [s.image]);
  const { book, num } = splitLabel(s.label);
  const style = size ? { width: size, height: size } : undefined;
  if (s.image && !failed) {
    return <img ref={img} className="scover" src={s.image} alt="" style={style} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} />;
  }
  return (
    <span className="scover scover-made" style={{ ...style, ["--c" as string]: s.color || "#1f2a54" }} aria-hidden="true">
      <span className="scover-staff" />
      {num ? <span className="scover-num">{num}</span> : <span className="scover-num scover-note">♪</span>}
      {book && <span className="scover-book">{book}</span>}
    </span>
  );
}

export function play(s: Card) {
  if (s.playUrl) playItem({ songId: s.id, slug: s.slug, title: s.title, composers: s.composers, label: s.label, url: s.playUrl });
}

/** A song as a tile: cover, title and book; a play button sits on the cover when it can play here. */
export function Tile({ s }: { s: Card }) {
  return (
    <li className="tile">
      <div className="tile-art">
        <Cover s={s} />
        {s.playUrl && (
          <button type="button" className="tile-play" aria-label={`Play ${s.title}`} onClick={() => play(s)}>
            <PlayIcon />
          </button>
        )}
      </div>
      <Link to={`/song/${s.slug}`} className="tile-title">{s.title}</Link>
      <span className="tile-sub">{s.label || cleanLine(s.firstLine || "")}</span>
    </li>
  );
}

/** A heading with an optional "see all" link, used above each row of tiles or songs. */
export function RowHead({ title, to, more = "See all" }: { title: string; to?: string; more?: string }) {
  return (
    <div className="rowhead">
      <h2>{title}</h2>
      {to && <Link to={to}>{more}</Link>}
    </div>
  );
}

/** Tiles that scroll sideways on a phone and sit in a grid on a wide screen. */
export function TileRow({ songs }: { songs: Card[] }) {
  return <ul className="tilerow">{songs.map((s) => <Tile key={s.id} s={s} />)}</ul>;
}
