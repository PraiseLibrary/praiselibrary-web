import { useEffect, useRef, useSyncExternalStore } from "react";
import type { Card } from "../data/types";
import { dockState, onDock, playHere, setStage, type DockState } from "../player/dock";
import { Cover, play } from "./Cover";
import { PlayIcon } from "./SongRow";

/** Starts Song for the day in its card, or brings it back there from the mini player. */
export function playDay(s: Card) { playHere(() => play(s)); }

const NOTE: Record<DockState, string> = {
  idle: "Plays right here. Minimise it to keep listening while you browse.",
  away: "Playing in the mini player",
  docked: "",
};
// Same rule as the player: YouTube and Vimeo are video, everything else in the library is audio.
const isVideo = (url: string) => /youtube(-nocookie)?\.com|youtu\.be|vimeo\.com/.test(url);

/** Song for the day's picture, which turns into the player. A video covers the picture; for audio the
 *  picture stays and the player sits under it. See app/player/dock.ts. */
export function DayPlayer({ s }: { s: Card }) {
  const box = useRef<HTMLDivElement>(null), slot = useRef<HTMLDivElement>(null);
  const url = s.playUrl!, video = isVideo(url);
  const state = useSyncExternalStore(onDock, dockState, () => "idle" as DockState);
  useEffect(() => {
    const el = video ? box.current : slot.current;
    if (el) setStage({ el, url });
    return () => setStage(null);
  }, [url, video]);
  return (
    <div ref={box} className="day" data-state={state} data-video={video}>
      <button type="button" className="day-poster" data-warm={url} aria-label={state === "away" ? `Show ${s.title} here` : `Play ${s.title}`} onClick={() => playDay(s)}>
        <Cover s={s} eager />
        <span className="day-play"><PlayIcon /></span>
      </button>
      <div ref={slot} className="day-slot">
        <div className="day-bar">
          <span role="status">{NOTE[state]}</span>
          {state === "away" && <button type="button" onClick={() => playHere()}>Show here</button>}
        </div>
      </div>
    </div>
  );
}
