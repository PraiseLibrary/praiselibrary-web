import { useEffect, useRef, useState } from "react";
import { sourceName } from "../lib/sources";

/** A source site's own small icon (YouTube, Vimeo, The Worship Book...). Leaves no gap if it can't load. */
export function SourceIcon({ k, size = 16, label }: { k: string; size?: number; label?: boolean }) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // It can fail before the page's code is running, so onError never fires: check once on start.
  useEffect(() => { const i = img.current; if (i && i.complete && i.naturalWidth === 0) setFailed(true); }, [k]);
  if (!k || failed) return null;
  return (
    <img ref={img} className="srcicon" src={`${import.meta.env.BASE_URL}icons/sources/${k}.png`} width={size} height={size}
      alt={label ? sourceName(k) : ""} title={sourceName(k)} loading="lazy" decoding="async" onError={() => setFailed(true)} />
  );
}

/** The sites a song can be heard on, as on the Bubble site's song cards. The first few, then "+2". */
export function SourceIcons({ keys, max = 3 }: { keys?: string[]; max?: number }) {
  if (!keys?.length) return null;
  const extra = keys.length - max;
  return (
    <span className="srcicons" role="img" aria-label={`On ${keys.map(sourceName).join(", ")}`}>
      {keys.slice(0, max).map((k) => <SourceIcon key={k} k={k} />)}
      {extra > 0 && <span className="srcmore" title={keys.slice(max).map(sourceName).join(", ")}>+{extra}</span>}
    </span>
  );
}
