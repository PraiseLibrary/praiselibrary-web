// Build-time data. Reads data/cache/*.json (written by scripts/fetch-data.mjs from Supabase)
// and builds the song, book and Bible-chapter indexes every pre-rendered page uses.
// ".server" keeps this file and the full data set out of the browser bundle.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { bookKey, chapterOf, cleanLine, list, refSlug } from "../lib/format";
import type { Book, Card, Song } from "./types";
export type { Book, BookEntry, Card, Resource, Song } from "./types";

const DIR = join(process.cwd(), "data", "cache");
const read = <T,>(name: string): T[] => JSON.parse(readFileSync(join(DIR, `${name}.json`), "utf8"));

type RawBook = { id: number; title: string; short_name: string | null; description: string | null; publisher: string | null; publish_date: number | null; website: string | null; image_url: string | null; color: string | null };
type RawHome = { id: number; key: string; sort_order: number | null; spine_color: string | null; spine_ink: string | null };
type RawSong = { id: number; slug: string; title: string; alternate_title: string | null; first_line: string | null; year_written: number | null; description: string | null; composers: string | null; lyricists: string | null; themes: string | null; bible_references: string | null; copyright_notes: string | null; key: string | null };
type RawSongBook = { song_id: number; book_id: number; song_number: number | null; page_number: number | null };
type RawRes = { resource_id: number; song_id: number; source: string | null; resource_type: string | null; title: string | null; artist_name: string | null; channel_name: string | null; external_link: string | null; embed_url: string | null; embed_blocked: boolean | null; image_url: string | null; album_title: string | null; section: string | null; section_rank: number | null; type_rank: number | null; source_rank: number | null };
type RawCard = { id: number; book_label: string | null; book_color: string | null; has_playable: boolean | null; play_embed_url: string | null; primary_reference: string | null };

function load() {
  const home = new Map(read<RawHome>("books_home").map((h) => [h.id, h]));
  const books: Book[] = read<RawBook>("books").map((b) => {
    const h = home.get(b.id);
    return {
      id: b.id, key: h?.key || bookKey(b), title: b.title, short: b.short_name || b.title, description: b.description,
      publisher: b.publisher, year: b.publish_date, website: b.website, image: b.image_url, color: b.color || "#1f2a54",
      spine: h?.spine_color || b.color || "#1f2a54", spineInk: h?.spine_ink === "dark" ? "dark" : "light", sort: h?.sort_order ?? 99,
    };
  });
  const bookById = new Map(books.map((b) => [b.id, b]));
  const cards = new Map(read<RawCard>("cards").map((c) => [c.id, c]));

  const songs: Song[] = read<RawSong>("songs").map((s) => {
    const c = cards.get(s.id);
    return {
      id: s.id, slug: s.slug, title: s.title, altTitle: s.alternate_title, firstLine: s.first_line, year: s.year_written,
      description: s.description, composers: list(s.composers), lyricists: list(s.lyricists), themes: list(s.themes),
      refs: list(s.bible_references), copyright: s.copyright_notes, key: s.key, books: [], resources: [],
      label: c?.book_label ?? null, color: c?.book_color ?? null, playUrl: c?.play_embed_url ?? null, image: null,
    };
  });
  const songById = new Map(songs.map((s) => [s.id, s]));

  for (const sb of read<RawSongBook>("song_books")) {
    const s = songById.get(sb.song_id), b = bookById.get(sb.book_id);
    if (s && b) s.books.push({ bookKey: b.key, bookTitle: b.title, bookShort: b.short, number: sb.song_number, page: sb.page_number });
  }
  const bookOrder = new Map(books.map((b) => [b.key, b.id]));
  for (const s of songs) s.books.sort((a, b) => (bookOrder.get(a.bookKey) ?? 0) - (bookOrder.get(b.bookKey) ?? 0));

  const raw = read<RawRes>("resources").filter((r) => r.external_link && songById.has(r.song_id));
  raw.sort((a, b) => (a.section_rank ?? 9) - (b.section_rank ?? 9) || (a.type_rank ?? 9) - (b.type_rank ?? 9) || (a.source_rank ?? 9) - (b.source_rank ?? 9) || a.resource_id - b.resource_id);
  for (const r of raw) {
    songById.get(r.song_id)!.resources.push({
      id: r.resource_id, source: r.source || "Link", type: r.resource_type || "Resource", title: r.title || r.resource_type || "Resource",
      artist: r.artist_name || r.channel_name, link: r.external_link!, embed: r.embed_blocked ? null : r.embed_url || null,
      blocked: !!r.embed_blocked, image: r.image_url, album: r.album_title, section: r.section || "Listen",
    });
  }
  // Card artwork: the first listening resource with an image, else the first book's cover.
  for (const s of songs) {
    const art = s.resources.find((r) => r.section === "Listen" && r.image) || s.resources.find((r) => r.image);
    const firstBook = s.books[0] && books.find((b) => b.key === s.books[0].bookKey);
    s.image = art?.image || firstBook?.image || null;
  }

  const byChapter = new Map<string, Song[]>();
  for (const s of songs) for (const ch of new Set(s.refs.map(chapterOf))) {
    if (!byChapter.has(ch)) byChapter.set(ch, []);
    byChapter.get(ch)!.push(s);
  }
  const chapters = [...byChapter.keys()].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const chapterBySlug = new Map(chapters.map((c) => [refSlug(c), c]));

  return { books, songs, songById, songBySlug: new Map(songs.map((s) => [s.slug, s])), byChapter, chapters, chapterBySlug };
}

let cache: ReturnType<typeof load> | null = null;
export const db = () => (cache ??= load());

export function toCard(s: Song): Card {
  return { id: s.id, slug: s.slug, title: s.title, firstLine: s.firstLine, label: s.label, color: s.color, image: s.image, playUrl: s.playUrl, composers: s.composers.join(", ") };
}

export function bookEntries(key: string) {
  return db().songs
    .flatMap((s) => s.books.filter((e) => e.bookKey === key).map((e) => ({ number: e.number, page: e.page, card: toCard(s) })))
    .sort((a, b) => (a.number ?? 1e9) - (b.number ?? 1e9) || a.card.title.localeCompare(b.card.title));
}

export function shelf() {
  const { books, songs } = db();
  return books
    .map((b) => ({ ...b, count: songs.filter((s) => s.books.some((e) => e.bookKey === b.key)).length }))
    .filter((b) => b.count > 0)
    .sort((a, b) => a.sort - b.sort);
}

/** Songs that share a Bible chapter with this one, grouped by chapter. */
export function relatedByChapter(s: Song, per = 8) {
  const { byChapter } = db();
  return [...new Set(s.refs.map(chapterOf))]
    .map((ch) => ({ chapter: ch, slug: refSlug(ch), songs: (byChapter.get(ch) || []).filter((o) => o.id !== s.id).slice(0, per).map(toCard) }))
    .filter((g) => g.songs.length);
}

/** Previous and next song in the song's first book. */
export function neighbours(s: Song) {
  const first = s.books[0];
  if (!first || first.number == null) return null;
  const list = bookEntries(first.bookKey).filter((e) => e.number != null);
  const i = list.findIndex((e) => e.card.id === s.id);
  return {
    book: first.bookShort,
    prev: i > 0 ? { number: list[i - 1].number, card: list[i - 1].card } : null,
    next: i >= 0 && i < list.length - 1 ? { number: list[i + 1].number, card: list[i + 1].card } : null,
  };
}

export const isGreenHymn = (s: Song) => /^Hymn \d+$/.test(s.title) && !!s.firstLine;
/** Name for page titles and structured data: Green "Hymn N" songs also carry their first line. */
export const fullName = (s: Song) => (isGreenHymn(s) ? `${s.title} – ${cleanLine(s.firstLine)}` : s.title);

/** Every address to pre-render, in sitemap order. */
export function allPaths() {
  const { songs, chapters } = db();
  return ["/", "/songs", "/bible", ...shelf().map((b) => `/books/${b.key}`), ...chapters.map((c) => `/bible/${refSlug(c)}`), ...songs.map((s) => `/song/${s.slug}`)];
}
