// Filter and sort state for All songs, kept in the address so a filtered list can be shared and Back works.
//   ?book=green,blue&theme=Prayer,Praise&bible=Psalm&ch=Psalm%2023&type=Sheet%20music&play=1&q=lord&sort=number&dir=desc
// Multi-value filters use commas; values never contain commas (book keys, theme names, Bible books, chapters, type labels).

export type FilterState = {
  book: string[]; theme: string[]; bible: string[]; ch: string[]; type: string[];
  play: boolean; q: string; sort: SortKey; dir: "asc" | "desc"; view: "list" | "grid";
};
export type SortKey = "title" | "number" | "firstline" | "added";
export const SORTS: { key: SortKey; label: string }[] = [
  { key: "title", label: "Title" },
  { key: "number", label: "Book and number" },
  { key: "firstline", label: "First line" },
  { key: "added", label: "Recently added" },
];
export const MULTI = ["book", "theme", "bible", "ch", "type"] as const;
export type MultiKey = (typeof MULTI)[number];

export function readFilters(p: URLSearchParams): FilterState {
  const list = (k: string) => (p.get(k) || "").split(",").map((x) => x.trim()).filter(Boolean);
  const sort = p.get("sort") as SortKey;
  return {
    book: list("book"), theme: list("theme"), bible: list("bible"), ch: list("ch"), type: list("type"),
    play: p.get("play") === "1", q: p.get("q") || "",
    sort: SORTS.some((s) => s.key === sort) ? sort : "title",
    dir: p.get("dir") === "desc" ? "desc" : "asc",
    view: p.get("view") === "grid" ? "grid" : "list",
  };
}

export function writeFilters(f: FilterState, keep?: URLSearchParams): URLSearchParams {
  const p = new URLSearchParams();
  for (const k of MULTI) if (f[k].length) p.set(k, f[k].join(","));
  if (f.play) p.set("play", "1");
  if (f.q) p.set("q", f.q);
  if (f.sort !== "title") p.set("sort", f.sort);
  if (f.dir === "desc") p.set("dir", "desc");
  if (f.view === "grid") p.set("view", "grid");
  const layout = keep?.get("layout");
  if (layout) p.set("layout", layout);
  return p;
}

export const activeCount = (f: FilterState) => MULTI.reduce((n, k) => n + f[k].length, 0) + (f.play ? 1 : 0);

/** One row of the All songs data (built at build time). */
export type Row = {
  id: number; slug: string; title: string; firstLine: string | null; label: string | null; color: string | null;
  image: string | null; playUrl: string | null; composers: string;
  b: string[]; t: string[]; r: string[]; c: string[]; y: string[]; o: number; // books, themes, Bible books, chapters, resource types, book order
};

export function applyFilters(rows: Row[], f: FilterState): Row[] {
  const q = f.q.trim().toLowerCase();
  const any = (have: string[], want: string[]) => !want.length || want.some((w) => have.includes(w));
  // Chapters narrow within their own Bible book; a Bible book with no chapter picked keeps all its chapters.
  const chBooks = new Set(f.ch.map((c) => c.replace(/\s+\d+$/, "")));
  const bibleOk = (r: Row) => {
    if (!f.bible.length && !f.ch.length) return true;
    const wholeBooks = f.bible.filter((b) => !chBooks.has(b));
    return r.r.some((b) => wholeBooks.includes(b)) || r.c.some((c) => f.ch.includes(c));
  };
  const out = rows.filter((r) =>
    any(r.b, f.book) && any(r.t, f.theme) && any(r.y, f.type) && bibleOk(r) && (!f.play || !!r.playUrl) &&
    (!q || `${r.title} ${r.firstLine ?? ""} ${r.composers} ${r.label ?? ""}`.toLowerCase().includes(q)));
  const by = {
    title: (a: Row, b: Row) => a.title.localeCompare(b.title, "en", { numeric: true }),
    firstline: (a: Row, b: Row) => (a.firstLine || "~").localeCompare(b.firstLine || "~", "en", { numeric: true }),
    added: (a: Row, b: Row) => b.id - a.id,
    number: (a: Row, b: Row) => a.o - b.o || a.title.localeCompare(b.title, "en", { numeric: true }),
  }[f.sort];
  out.sort(by);
  if (f.dir === "desc") out.reverse();
  return out;
}

/** "3 filters" style summary for the collapsed bars. */
export function summary(f: FilterState, books: { key: string; short: string }[]): string {
  const parts = [
    ...f.book.map((k) => books.find((b) => b.key === k)?.short || k), ...f.theme, ...f.bible.filter((b) => !f.ch.some((c) => c.startsWith(b + " "))), ...f.ch, ...f.type,
    ...(f.play ? ["Playable"] : []),
  ];
  return parts.length ? parts.join(" · ") : "All songs";
}
