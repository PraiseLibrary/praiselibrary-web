import { useState } from "react";
import { Link } from "react-router";
import type { Card } from "../data/types";
import { cleanLine } from "../lib/format";
import { playItem } from "../lib/play";
import { Art, PlayIcon } from "./SongRow";

/** Home "Song for the Day": one playable song a day, with "Another song" for the next pick. */
export function SongForTheDay({ songs }: { songs: (Card & { refs?: string })[] }) {
  const [i, setI] = useState(0);
  const s = songs[i % songs.length];
  const line = cleanLine(s.firstLine);
  return (
    <section className="card sotd" aria-label="Song for the day">
      <Art src={s.image} color={s.color} size={120} />
      <div className="sotd-text">
        <p className="label">{i === 0 ? "Song for the day" : "Another song"}</p>
        <h2><Link to={`/song/${s.slug}`}>{s.title}</Link></h2>
        {line && line.toLowerCase() !== s.title.toLowerCase() && <p className="quote">“{line}”</p>}
        <p className="muted small">{[s.label, s.composers, s.refs].filter(Boolean).join(" · ")}</p>
        <p className="actions">
          <button type="button" className="btn primary" onClick={() => playItem({ songId: s.id, slug: s.slug, title: s.title, composers: s.composers, label: s.label, url: s.playUrl! })}>
            <PlayIcon /> Play
          </button>
          <button type="button" className="btn ghost" onClick={() => setI(i + 1)}>Another song</button>
        </p>
      </div>
    </section>
  );
}
