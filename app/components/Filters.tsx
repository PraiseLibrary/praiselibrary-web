// Filter and sort controls for All songs, in three layouts for Josh to choose from (?layout=a|b|c on the preview).
//   A  Slide-in panel: a "Filters" button opens a panel (from the right on a computer, from the bottom on a phone).
//   B  Pill bar: one pill per filter, each opening its own small checklist.
//   C  Inline bar: one "Filter & sort" bar that opens in place, above the list.
// All three share the same state (app/lib/filters.ts), checklists and active-filter chips.
import { useEffect, useRef, useState } from "react";
import { SORTS, activeCount, summary, type FilterState, type MultiKey, type SortKey } from "../lib/filters";

export type Opt = [value: string, count: number, label?: string];
export type Options = { book: Opt[]; theme: Opt[]; bible: Opt[]; ch: Opt[]; type: Opt[] };
type Props = { f: FilterState; opts: Options; books: { key: string; short: string }[]; count: number; set: (f: FilterState) => void };

const TITLES: Record<MultiKey, string> = { book: "Song book", theme: "Theme", bible: "Bible book", ch: "Chapter", type: "Resources" };

/** Chapters offered: only those in the Bible books picked (a long list otherwise means nothing). */
function chapterOpts(f: FilterState, opts: Options): Opt[] {
  if (!f.bible.length) return [];
  return opts.ch.filter(([c]) => f.bible.includes(c.replace(/\s+\d+$/, "")));
}

export function CheckList({ options, selected, onChange, searchable }: { options: Opt[]; selected: string[]; onChange: (v: string[]) => void; searchable?: boolean }) {
  const [q, setQ] = useState("");
  const shown = q ? options.filter(([v, , l]) => (l || v).toLowerCase().includes(q.toLowerCase())) : options;
  const toggle = (v: string) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);
  return (
    <div className="checklist">
      {searchable && options.length > 12 && (
        <input className="input small-input" type="search" placeholder="Find…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find in list" />
      )}
      <ul>
        {shown.map(([v, n, l]) => (
          <li key={v}>
            <label className={selected.includes(v) ? "on" : ""}>
              <input type="checkbox" checked={selected.includes(v)} onChange={() => toggle(v)} />
              <span className="cl-label">{l || v}</span>
              <span className="cl-n">{n}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Section({ k, f, opts, set }: { k: MultiKey; f: FilterState; opts: Options; set: Props["set"] }) {
  const options = k === "ch" ? chapterOpts(f, opts) : opts[k];
  if (k === "ch" && !options.length) return <p className="muted small">Pick a Bible book first, then choose chapters.</p>;
  return <CheckList options={options} selected={f[k]} searchable={k !== "book"} onChange={(v) => {
    const next = { ...f, [k]: v };
    // Dropping a Bible book drops its chapters too.
    if (k === "bible") next.ch = f.ch.filter((c) => v.includes(c.replace(/\s+\d+$/, "")));
    set(next);
  }} />;
}

export function SortControl({ f, set }: { f: FilterState; set: Props["set"] }) {
  return (
    <span className="sortctl">
      <label className="sr-only" htmlFor="sortby">Sort by</label>
      <select id="sortby" className="select" value={f.sort} onChange={(e) => set({ ...f, sort: e.target.value as SortKey })}>
        {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>
      <button type="button" className="btn ghost sq" onClick={() => set({ ...f, dir: f.dir === "asc" ? "desc" : "asc" })}
        aria-label={f.dir === "asc" ? "Ascending: tap for descending" : "Descending: tap for ascending"} title={f.dir === "asc" ? "Ascending" : "Descending"}>
        {f.dir === "asc" ? "A→Z" : "Z→A"}
      </button>
      <button type="button" className="btn ghost sq" onClick={() => set({ ...f, view: f.view === "list" ? "grid" : "list" })} aria-label={f.view === "list" ? "Show as cards" : "Show as list"} title={f.view === "list" ? "Cards" : "List"}>
        {f.view === "list"
          ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1" /><rect x="13" y="4" width="7" height="7" rx="1" /><rect x="4" y="13" width="7" height="7" rx="1" /><rect x="13" y="13" width="7" height="7" rx="1" /></svg>
          : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>}
      </button>
    </span>
  );
}

export function ActiveChips({ f, books, set }: { f: FilterState; books: Props["books"]; set: Props["set"] }) {
  const chips: { label: string; remove: () => void }[] = [];
  const keys: MultiKey[] = ["book", "theme", "bible", "ch", "type"];
  for (const k of keys) for (const v of f[k]) {
    chips.push({
      label: k === "book" ? books.find((b) => b.key === v)?.short || v : v,
      remove: () => {
        const next = { ...f, [k]: f[k].filter((x) => x !== v) };
        if (k === "bible") next.ch = f.ch.filter((c) => !c.startsWith(v + " "));
        set(next);
      },
    });
  }
  if (f.play) chips.push({ label: "Playable", remove: () => set({ ...f, play: false }) });
  if (!chips.length) return null;
  return (
    <div className="chiprow" aria-label="Active filters">
      {chips.map((c) => (
        <button key={c.label} type="button" className="fchip" onClick={c.remove} aria-label={`Remove filter ${c.label}`}>{c.label} <span aria-hidden="true">×</span></button>
      ))}
      <button type="button" className="linkbtn" onClick={() => set({ ...f, book: [], theme: [], bible: [], ch: [], type: [], play: false })}>Clear all</button>
    </div>
  );
}

function PlayToggle({ f, set }: { f: FilterState; set: Props["set"] }) {
  return <label className="check"><input type="checkbox" checked={f.play} onChange={(e) => set({ ...f, play: e.target.checked })} /> Playable here</label>;
}

function useEscape(on: boolean, close: () => void) {
  useEffect(() => {
    if (!on) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [on, close]);
}

// ---------- Layout A: slide-in panel ----------
export function LayoutA({ f, opts, books, count, set }: Props) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  useEscape(open, close);
  useEffect(() => { document.body.classList.toggle("noscroll", open); return () => document.body.classList.remove("noscroll"); }, [open]);
  const n = activeCount(f);
  return (
    <div className="fl-a">
      <div className="toolbar">
        <button type="button" className={`btn ${n ? "primary" : ""}`} onClick={() => setOpen(true)} aria-expanded={open}>
          <FilterIcon /> Filters{n ? ` (${n})` : ""}
        </button>
        <SortControl f={f} set={set} />
      </div>
      <ActiveChips f={f} books={books} set={set} />
      {open && (
        <div className="drawer-bg" onClick={close}>
          <aside className="drawer" role="dialog" aria-modal="true" aria-label="Filters" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head"><strong>Filters</strong><button type="button" className="btn ghost" onClick={close}>Close</button></div>
            <div className="drawer-body">
              <PlayToggle f={f} set={set} />
              {(["book", "theme", "bible", "ch", "type"] as MultiKey[]).map((k) => (
                <details key={k} className="fsec" open={k === "book" || f[k].length > 0 || (k === "ch" && f.bible.length > 0)}>
                  <summary>{TITLES[k]}{f[k].length ? <span className="fsec-n">{f[k].length}</span> : null}</summary>
                  <Section k={k} f={f} opts={opts} set={set} />
                </details>
              ))}
            </div>
            <div className="drawer-foot">
              <button type="button" className="linkbtn" onClick={() => set({ ...f, book: [], theme: [], bible: [], ch: [], type: [], play: false })}>Clear all</button>
              <button type="button" className="btn primary" onClick={close}>Show {count} song{count === 1 ? "" : "s"}</button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

// ---------- Layout B: pill bar with a small checklist per pill ----------
export function LayoutB({ f, opts, books, count, set }: Props) {
  const [open, setOpen] = useState<MultiKey | null>(null);
  const close = () => setOpen(null);
  useEscape(!!open, close);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => { if (!bar.current?.contains(e.target as Node)) close(); };
    document.addEventListener("mousedown", click);
    return () => document.removeEventListener("mousedown", click);
  }, [open]);
  return (
    <div className="fl-b" ref={bar}>
      <div className="pillbar" role="toolbar" aria-label="Filters">
        {(["book", "theme", "bible", "ch", "type"] as MultiKey[]).map((k) => (
          <button key={k} type="button" className={`pill ${f[k].length ? "on" : ""} ${open === k ? "open" : ""}`} aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>
            {TITLES[k]}{f[k].length ? ` · ${f[k].length}` : ""} ▾
          </button>
        ))}
        <button type="button" className={`pill ${f.play ? "on" : ""}`} aria-pressed={f.play} onClick={() => set({ ...f, play: !f.play })}>Playable</button>
        <SortControl f={f} set={set} />
      </div>
      {open && (
        <div className="popover" role="dialog" aria-label={TITLES[open]}>
          <div className="drawer-head"><strong>{TITLES[open]}</strong><button type="button" className="btn ghost" onClick={close}>Done · {count}</button></div>
          <Section k={open} f={f} opts={opts} set={set} />
        </div>
      )}
      <ActiveChips f={f} books={books} set={set} />
    </div>
  );
}

// ---------- Layout C: one bar that opens in place ----------
export function LayoutC({ f, opts, books, count, set }: Props) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<MultiKey>("book");
  return (
    <div className="fl-c">
      <button type="button" className="fbar" aria-expanded={open} onClick={() => setOpen(!open)}>
        <FilterIcon />
        <span className="fbar-text"><strong>Filter &amp; sort</strong><span className="muted small">{summary(f, books)} · {SORTS.find((s) => s.key === f.sort)?.label} {f.dir === "asc" ? "↑" : "↓"}</span></span>
        <span aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <div className="fpanel">
          <div className="toolbar"><SortControl f={f} set={set} /><PlayToggle f={f} set={set} /></div>
          <div className="ftabs" role="tablist">
            {(["book", "theme", "bible", "ch", "type"] as MultiKey[]).map((k) => (
              <button key={k} role="tab" aria-selected={tab === k} type="button" className={`ftab ${tab === k ? "on" : ""}`} onClick={() => setTab(k)}>
                {TITLES[k]}{f[k].length ? ` · ${f[k].length}` : ""}
              </button>
            ))}
          </div>
          <div className="fpanel-body"><Section k={tab} f={f} opts={opts} set={set} /></div>
          <p className="fpanel-foot"><button type="button" className="btn primary" onClick={() => setOpen(false)}>Show {count} song{count === 1 ? "" : "s"}</button></p>
        </div>
      )}
      {!open && <ActiveChips f={f} books={books} set={set} />}
    </div>
  );
}

function FilterIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>;
}
