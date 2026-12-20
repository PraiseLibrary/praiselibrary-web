import { useEffect, useState } from "react";
import { SUPABASE_URL } from "../config";

// Bible text for a song's references, from the cm-bible Edge Function (same as the Bubble site).
// One tab per reference. KJV is the default; the version picker is remembered in this browser.
// On a phone the text stays folded until tapped, so the section only takes a line or two.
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

function useMobile() {
  const [m, setM] = useState(false);
  useEffect(() => {
    const q = matchMedia("(max-width: 767px)");
    const on = () => setM(q.matches);
    on(); q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return m;
}

export function BiblePanel({ refs }: { refs: string[] }) {
  const [version, setVersion] = useState<V>("KJV");
  const [tab, setTab] = useState(0);
  const [open, setOpen] = useState(false);
  const mobile = useMobile();
  useEffect(() => {
    try { const v = localStorage.getItem("pl_bible_v") as V | null; if (v && VERSIONS.includes(v)) setVersion(v); } catch {}
  }, []);
  const pick = (v: V) => { setVersion(v); try { localStorage.setItem("pl_bible_v", v); } catch {} };
  if (!refs.length) return null;
  const showText = !mobile || open;
  const ref = refs[Math.min(tab, refs.length - 1)];
  return (
    <section className={`card bible ${showText ? "open" : "folded"}`}>
      <div className="bible-head">
        <h2 className="label">Bible</h2>
        <label className="small muted">
          Version{" "}
          <select value={version} onChange={(e) => pick(e.target.value as V)} className="select">
            {VERSIONS.map((v) => <option key={v}>{v}</option>)}
          </select>
        </label>
      </div>
      <div className="reftabs" role="tablist" aria-label="Bible passages">
        {refs.map((r, i) => (
          <button key={r} type="button" role="tab" aria-selected={i === tab} className={`reftab ${i === tab ? "on" : ""}`}
            onClick={() => { setTab(i); if (mobile) setOpen(true); }}>{r}</button>
        ))}
      </div>
      {showText ? (
        <div role="tabpanel">
          <Passage key={`${ref}|${version}`} reference={ref} version={version} />
          {mobile && <button type="button" className="linkbtn" onClick={() => setOpen(false)}>Hide passage ▴</button>}
        </div>
      ) : (
        <button type="button" className="linkbtn" onClick={() => setOpen(true)} aria-expanded="false">Read {ref} ▾</button>
      )}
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
          {data.ref !== reference && <p className="muted small">{data.ref}</p>}
          <p className="verses">
            {shown.map((v) => (
              <span key={`${v.c ?? ""}-${v.n}`}><sup>{v.c ? `${v.c}:` : ""}{v.n}</sup> {v.t} </span>
            ))}
          </p>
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
