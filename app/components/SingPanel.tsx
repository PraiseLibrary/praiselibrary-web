// "How would you like to sing it?" on song pages: one picture button per kind of resource the song has,
// and the links for the chosen kind underneath (Josh, 26 Dec 2026). Every link is in the page from the start,
// hidden until its kind is chosen, so search engines and saved pages keep them all.
import { useRef, useState } from "react";
import type { Resource } from "../data/types";
import type { PItem } from "../lib/playlists";
import { trackClick } from "../lib/play";
import { AddToPlaylist } from "./AddToPlaylist";
import { Icon, type IconName } from "./Icons";
import { Art, PlayIcon } from "./SongRow";
import { SourceIcon } from "./SourceIcon";

const KINDS: { name: string; icon: IconName; types: string[] }[] = [
  { name: "Listen", icon: "listen", types: ["Official Recording", "Video"] },
  { name: "Backing track", icon: "backing", types: ["Backing Track"] },
  { name: "Piano only", icon: "piano", types: ["Piano Only Track"] },
  { name: "Instrumental", icon: "instrumental", types: ["Instrumental"] },
  { name: "Vocal parts", icon: "vocal", types: ["Vocal Parts"] },
  { name: "Sheet music", icon: "sheet", types: ["Sheet Music"] },
  { name: "Lyrics", icon: "lyrics", types: ["Lyrics"] },
];
const known = new Set(KINDS.flatMap((k) => k.types));

/** The kinds this song has, in order. A type added to the database later joins Listen until it has its own icon. */
export function kindsOf(resources: Resource[]) {
  return KINDS.map((k, i) => ({ ...k, items: resources.filter((r) => k.types.includes(r.type) || (i === 0 && !known.has(r.type))) })).filter((k) => k.items.length);
}

export function SingPanel({ resources, songId, title, color, image, base, onPlay }: {
  resources: Resource[]; songId: number; title: string; color: string | null; image: string | null; base: PItem; onPlay: (r: Resource) => void;
}) {
  const kinds = kindsOf(resources);
  const [on, setOn] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  if (!kinds.length) return null;
  // Left and right arrows move between the picture buttons, as with any set of tabs.
  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const n = (on + step + kinds.length) % kinds.length;
    setOn(n);
    tabs.current?.querySelectorAll<HTMLElement>("button")[n]?.focus();
  };
  const plain = title.replace(/\s*\([^)]*\)$/, "").toLowerCase();
  return (
    <>
      <div className="kinds" role="tablist" aria-label="Kinds of resource" ref={tabs} onKeyDown={onKey}>
        {kinds.map((k, i) => (
          <button key={k.name} type="button" role="tab" id={`kind-${i}`} aria-selected={i === on} aria-controls={`kind-panel-${i}`} tabIndex={i === on ? 0 : -1} className={`kind k-${k.icon}`} onClick={() => setOn(i)}>
            <span className="kind-pic"><Icon name={k.icon} size={42} width={1.5} /></span>
            <span className="kind-name">{k.name}</span>
          </button>
        ))}
      </div>
      {kinds.map((k, i) => (
        <div key={k.name} role="tabpanel" id={`kind-panel-${i}`} aria-labelledby={`kind-${i}`} hidden={i !== on}>
        <ul className="res">
          {k.items.map((r) => {
            // Most links are simply titled with the song's name; then the site they are on says more.
            const same = [title.toLowerCase(), plain].includes(r.title.trim().toLowerCase());
            const sub = [same ? null : r.source, r.type, r.artist].filter(Boolean).join(" · ");
            return (
              <li key={r.id} className="resrow">
                <span className="resart"><Art src={r.image} color={color} size={48} /><SourceIcon k={r.icon} size={24} /></span>
                <span className="restext">
                  <span className="restitle">{same ? r.source : r.title}</span>
                  <span className="muted small">{sub}{r.album && <span className="hide-xs"> · album “{r.album}”</span>}{r.blocked && " · plays on its own site"}</span>
                </span>
                {r.embed && (
                  <button type="button" className="iconbtn" aria-label={`Play ${r.source} ${r.type}`} data-warm={r.embed} onClick={() => onPlay(r)}>
                    <PlayIcon />
                  </button>
                )}
                {r.embed && r.section === "Listen" && <AddToPlaylist compact item={{ ...base, r: r.id, d: `${r.source} · ${r.type}`, t: r.type, u: r.embed, i: r.image || image }} what={`this ${r.source} ${r.type.toLowerCase()}`} />}
                <a href={r.link} target="_blank" rel="noopener" className="iconbtn ghost" aria-label={`Open on ${r.source}`} onClick={() => trackClick(songId, r.id)}><Icon name="out" size={18} width={2} /></a>
              </li>
            );
          })}
        </ul>
        </div>
      ))}
    </>
  );
}
