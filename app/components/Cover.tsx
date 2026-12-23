import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { Card } from "../data/types";
import { playItem } from "../lib/play";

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
    return <img ref={img} className="scover" src={s.image} alt="" style={style} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" onError={() => setFailed(true)} />;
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

/** A heading with an optional "see all" link, used above each row of tiles or songs. */
export function RowHead({ title, to, more = "See all" }: { title: string; to?: string; more?: string }) {
  return (
    <div className="rowhead">
      <h2>{title}</h2>
      {to && <Link to={to}>{more}</Link>}
    </div>
  );
}
