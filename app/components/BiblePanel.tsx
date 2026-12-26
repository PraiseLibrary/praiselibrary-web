import { useEffect, useRef, useState } from "react";
import { SUPABASE_URL } from "../config";
import { Icon } from "./Icons";

// Bible text for a song's references, from the cm-bible Edge Function (same as the Bubble site).
// One tab per reference. KJV is the default; the version picker is remembered in this browser.
// The first few verses show, with a large first letter when the passage starts at verse 1.
// The copyrighted versions follow the function's display limits (it returns a link instead of text when a
// passage is too long, and serves one-chapter books one half at a time).
const VERSIONS = ["KJV", "NKJV", "ESV", "NIV", "NLT", "NET"] as const;
type V = (typeof VERSIONS)[number];
type Verse = { n: number; t: string; c?: number };
type Res = {
  ok: boolean; ref: string; version: string; label: string; verses?: Verse[]; copyright?: string; link: string;
  reason?: string; half?: number; otherRef?: string; skippedVerse?: number;
};
const PREVIEW = 4;

/** True once the element is near the screen, so a passage far down a phone page isn't fetched until it is wanted. */
function useNear<T extends Element>() {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current || !("IntersectionObserver" in window)) { setNear(true); return; }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: "400px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return [ref, near] as const;
}

export function BiblePanel({ refs }: { refs: string[] }) {
  const [version, setVersion] = useState<V>("KJV");
  const [tab, setTab] = useState(0);
  const [box, near] = useNear<HTMLElement>();
  useEffect(() => {
    try { const v = localStorage.getItem("pl_bible_v") as V | null; if (v && VERSIONS.includes(v)) setVersion(v); } catch {}
  }, []);
  const pick = (v: V) => { setVersion(v); try { localStorage.setItem("pl_bible_v", v); } catch {} };
  if (!refs.length) return null;
  const ref = refs[Math.min(tab, refs.length - 1)];
  return (
    <section className="bible" ref={box} aria-labelledby="bible-h">
      <div className="bible-head">
        <h2 id="bible-h">{refs.length > 1 ? "The passages" : "The passage"}</h2>
        <span className="pillselect">
          <select value={version} onChange={(e) => pick(e.target.value as V)} aria-label="Bible version">
            {VERSIONS.map((v) => <option key={v}>{v}</option>)}
          </select>
          <Icon name="down" size={18} width={2} />
        </span>
      </div>
      {refs.length > 1 && (
        <div className="reftabs" role="tablist" aria-label="Bible passages">
          {refs.map((r, i) => (
            <button key={r} type="button" role="tab" aria-selected={i === tab} className={`reftab ${i === tab ? "on" : ""}`} onClick={() => setTab(i)}>{r}</button>
          ))}
        </div>
      )}
      <div {...(refs.length > 1 ? { role: "tabpanel", "aria-label": ref } : {})}>
        {near ? <Passage key={`${ref}|${version}`} reference={ref} version={version} /> : <p className="muted small">{ref}</p>}
      </div>
    </section>
  );
}

function Passage({ reference, version }: { reference: string; version: V }) {
  const [data, setData] = useState<Res | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [half, setHalf] = useState(1);
  useEffect(() => {
    const ac = new AbortController();
    setData(null); setFailed(false);
    const q = new URLSearchParams({ ref: reference, v: version });
    if (half === 2) q.set("half", "2");
    fetch(`${SUPABASE_URL}/functions/v1/cm-bible?${q}`, { signal: ac.signal })
      .then((r) => r.json())
      .then((j: Res) => setData(j))
      .catch((e) => { if (e.name !== "AbortError") setFailed(true); });
    return () => ac.abort();
  }, [reference, version, half]);

  const verses = data?.verses ?? [];
  const shown = open ? verses : verses.slice(0, PREVIEW);
  return (
    <div className="passage">
      {!data && !failed && <p className="muted small">Loading…</p>}
      {failed && <p className="muted small">Bible text isn't available right now. <a href={`https://www.biblegateway.com/passage/?search=${encodeURIComponent(reference)}&version=${version}`} target="_blank" rel="noopener">Read it on Bible Gateway</a>.</p>}
      {data && !data.ok && (
        <p className="muted small">
          {data.reason === "too_long" ? "This passage is too long to show here in this version. " : "This version can't be shown here yet. "}
          <a href={data.link} target="_blank" rel="noopener">Read {data.ref} ({version})</a>
        </p>
      )}
      {data?.ok && (
        <>
          <p className={`verses${verses[0]?.n === 1 ? " capped" : ""}`}>
            {shown.map((v, i) => (
              <span key={`${v.c ?? ""}-${v.n}`}>{!(i === 0 && v.n === 1) && <sup>{v.c ? `${v.c}:` : ""}{v.n}</sup>} {v.t} </span>
            ))}
          </p>
          <p className="muted small">{data.ref}</p>
          {verses.length > PREVIEW && (
            <button type="button" className="linkbtn" onClick={() => setOpen(!open)}>
              {open ? "Show less" : `Show all ${verses.length} verses`}
            </button>
          )}
          {data.otherRef && (
            <p className="small">
              <button type="button" className="linkbtn" onClick={() => { setHalf(half === 1 ? 2 : 1); setOpen(false); }}>Show {data.otherRef}</button>
              {data.skippedVerse ? <span className="muted"> · verse {data.skippedVerse} <a href={data.link} target="_blank" rel="noopener">is on the publisher's site</a></span> : null}
            </p>
          )}
          {data.copyright && <p className="muted tiny">{data.copyright}</p>}
        </>
      )}
    </div>
  );
}
