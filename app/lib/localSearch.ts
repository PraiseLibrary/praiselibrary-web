// Search on the phone, from search-index.json (built daily, saved for offline use).
// Handles titles, first lines, composers, themes, Bible passages and book numbers ("G141", "green 141",
// "o 52", "Blue Hymn Book 93"). The database search adds spelling tolerance and synonyms when it answers.

import type { Card } from "../data/types";

type Entry = { i: number; s: string; t: string; f: string; l: string; k: string; a: string; p: string; n: string; r: string; h: string; b: string[]; o?: string };
type Book = { key: string; title: string; short: string; ref?: boolean };
export type Index = { books: Book[]; songs: Entry[] };
export type Hit = { id: number; title: string; slug: string; first_line: string | null; book_label: string | null; book_color: string | null; image_url: string | null; composers: string | null; match_kind: string | null; total_count?: number };

/** A song list row from an index entry. */
export const entryToCard = (e: Entry): Card => ({ id: e.i, slug: e.s, title: e.t, firstLine: e.f || null, label: e.l || null, color: e.k || null, image: e.a || null, playUrl: e.p || null, composers: e.n, sources: e.o ? e.o.split(",") : [] });

let loading: Promise<Index | null> | null = null;
export function loadIndex(): Promise<Index | null> {
  loading ??= fetch(`${import.meta.env.BASE_URL}search-index.json`).then((r) => (r.ok ? r.json() : null)).catch(() => { loading = null; return null; });
  return loading;
}

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[’'`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const LETTER: Record<string, string> = { g: "green", o: "orange", p: "purple" };

function bookNumber(q: string, books: Book[]): { key: string; num: string } | null {
  const m = q.match(/^([a-z][a-z ]*?)\s*#?\s*(\d{1,3})$/);
  if (!m) return null;
  const word = m[1].trim();
  if (LETTER[word]) return { key: LETTER[word], num: m[2] };
  const b = books.find((x) => [norm(x.short), norm(x.title), norm(x.key)].includes(word)) ||
    books.find((x) => norm(x.title).startsWith(word) && word.length >= 3);
  return b ? { key: b.key, num: m[2] } : null;
}

export function searchLocal(index: Index, raw: string, limit = 30): { hits: Hit[]; books: Book[] } {
  const q = norm(raw);
  if (!q) return { hits: [], books: [] };
  const toHit = (e: Entry, kind: string): Hit => ({ id: e.i, title: e.t, slug: e.s, first_line: e.f || null, book_label: e.l || null, book_color: e.k || null, image_url: e.a || null, composers: e.n || null, match_kind: kind });

  const bn = bookNumber(q, index.books);
  if (bn) {
    const exact = index.songs.filter((e) => e.b.includes(`${bn.key}:${bn.num}`));
    if (exact.length) return { hits: exact.map((e) => toHit(e, "number")), books: [] };
  }
  const words = q.split(" ");
  const scored: [number, Entry][] = [];
  for (const e of index.songs) {
    const title = norm(e.t), first = norm(e.f), refs = norm(e.r);
    const hay = `${title} ${first} ${norm(e.n)} ${refs} ${norm(e.h)} ${norm(e.l)}`;
    const tokens = new Set(hay.split(" "));
    // Numbers must match whole ("23" finds Psalm 23, not Psalm 123); words may match part of a word.
    if (!words.every((w) => (/^\d+$/.test(w) ? tokens.has(w) : hay.includes(w)))) continue;
    let score = 0;
    if (title === q || first === q) score = 100;
    else if (title.startsWith(q)) score = 80;
    else if (first.startsWith(q)) score = 70;
    else if (title.includes(q)) score = 60;
    else if (first.includes(q)) score = 50;
    else if (refs.split(" ").join(" ").includes(q)) score = 45;
    else score = 20;
    scored.push([score, e]);
  }
  scored.sort((a, b) => b[0] - a[0] || a[1].t.localeCompare(b[1].t, "en", { numeric: true }));
  const books = index.books.filter((b) => !b.ref && words.every((w) => `${norm(b.title)} ${norm(b.short)}`.includes(w)));
  return { hits: scored.slice(0, limit).map(([, e]) => toHit(e, "local")), books };
}
