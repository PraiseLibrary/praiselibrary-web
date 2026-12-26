// Build-time data. Reads data/cache/*.json (written by scripts/fetch-data.mjs from Supabase)
// and builds the song, book and Bible-chapter indexes every pre-rendered page uses.
// ".server" keeps this file and the full data set out of the browser bundle.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { bookKey, chapterOf, chapterOrder, cleanLine, list, refSlug } from "../lib/format";
import { hostOf, keyOfHost, keyOfName, orderKeys, sourceKey } from "../lib/sources";
import type { Album, Book, Card, InfoEntry, LyricStep, Person, Song } from "./types";
export type { Album, Book, BookEntry, Card, InfoEntry, Person, Resource, Song } from "./types";

const DIR = join(process.cwd(), "data", "cache");
const read = <T,>(name: string): T[] => {
  try { return JSON.parse(readFileSync(join(DIR, `${name}.json`), "utf8")); }
  catch (e) { if (["lyrics", "featured", "book_links", "popular_albums", "book_popular"].includes(name)) return []; throw e; }
};
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
/** Address for people and albums: "<id>-<name>". The id keeps old links working if a name is corrected. */
export const idSlug = (id: number, name: string) => `${id}-${slugify(name) || "x"}`;
type RawPerson = { id: number; full_name: string; kind: string | null; biography: string | null; location: string | null; website: string | null };
type RawContrib = { song_id: number; person_id: number; contribution_type: string | null };
type RawAlbum = { id: number; title: string; album_type: string | null; year: number | null; description: string | null; label: string | null; spotify_url: string | null; cover_image_url: string | null; website: string | null };
type RawSongAlbum = { song_id: number; album_id: number; track_number: number | null; track_label: string | null; artist: string | null };
type RawInfo = { id: number | string; kind: string; sort_order: number | string | null; year_label: string | null; title: string; subtitle: string | null; body: string | null; url: string | null; url_label: string | null; status: string | null };

type RawBook = { id: number; title: string; short_name: string | null; description: string | null; publisher: string | null; publish_date: number | null; website: string | null; image_url: string | null; color: string | null; buy_note?: string | null; buy_label?: string | null; buy_url?: string | null; buy_url_au?: string | null };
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
      listed: !!h,
      buy: b.buy_url ? { note: b.buy_note ?? null, label: b.buy_label || "Buy this book", url: b.buy_url, urlAu: b.buy_url_au ?? null } : null,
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
      composerLinks: [], albums: [], lyrics: null,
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
      blocked: !!r.embed_blocked, icon: sourceKey(r.source, r.external_link), image: r.image_url, album: r.album_title, section: r.section || "Listen",
    });
  }
  // Card artwork, as chosen by the database (same as the Bubble site): album art, then the song book's
  // cover, then a video still.
  for (const a of read<{ id: number; image_url: string | null }>("art")) {
    const s = songById.get(a.id);
    if (s) s.image = a.image_url;
  }

  const byChapter = new Map<string, Song[]>();
  for (const s of songs) for (const ch of new Set(s.refs.map(chapterOf))) {
    if (!byChapter.has(ch)) byChapter.set(ch, []);
    byChapter.get(ch)!.push(s);
  }
  const chapters = [...byChapter.keys()].sort((a, b) => { const x = chapterOrder(a), y = chapterOrder(b); return x[0] - y[0] || x[1] - y[1] || a.localeCompare(b); });
  const chapterBySlug = new Map(chapters.map((c) => [refSlug(c), c]));

  // Composers (Song Contributors -> People)
  const people = new Map(read<RawPerson>("people").map((p) => [p.id, p]));
  const personSongs = new Map<number, Song[]>();
  for (const c of read<RawContrib>("contributors")) {
    const s = songById.get(c.song_id), p = people.get(c.person_id);
    if (!s || !p || (c.contribution_type && c.contribution_type !== "composer")) continue;
    if (s.composerLinks.some((x) => x.id === p.id)) continue;
    s.composerLinks.push({ id: p.id, name: p.full_name, slug: idSlug(p.id, p.full_name) });
    if (!personSongs.has(p.id)) personSongs.set(p.id, []);
    personSongs.get(p.id)!.push(s);
  }
  const persons: Person[] = [...personSongs.keys()].map((id) => {
    const p = people.get(id)!;
    return { id, slug: idSlug(id, p.full_name), name: p.full_name, kind: p.kind, bio: p.biography, location: p.location, website: p.website };
  }).sort((a, b) => a.name.localeCompare(b.name));

  // Albums
  const rawAlbums = new Map(read<RawAlbum>("albums").map((a) => [a.id, a]));
  const albumTracks = new Map<number, { song: Song; track: number | null; label: string | null; artist: string | null }[]>();
  for (const t of read<RawSongAlbum>("song_albums")) {
    const s = songById.get(t.song_id), a = rawAlbums.get(t.album_id);
    if (!s || !a) continue;
    if (!albumTracks.has(a.id)) albumTracks.set(a.id, []);
    const list = albumTracks.get(a.id)!;
    if (!list.some((x) => x.song.id === s.id)) list.push({ song: s, track: t.track_number, label: t.track_label, artist: t.artist });
    if (!s.albums.some((x) => x.id === a.id)) s.albums.push({ id: a.id, slug: idSlug(a.id, a.title), title: a.title, year: a.year, track: t.track_label || (t.track_number != null ? String(t.track_number) : null), image: a.cover_image_url });
  }
  const albums: Album[] = [...albumTracks.keys()].map((id) => {
    const a = rawAlbums.get(id)!;
    const artists = [...new Set(albumTracks.get(id)!.map((t) => t.artist).filter(Boolean))] as string[];
    return { id, slug: idSlug(id, a.title), title: a.title, type: a.album_type, year: a.year, description: a.description, label: a.label, spotify: a.spotify_url, cover: a.cover_image_url, website: a.website, artist: artists.length === 1 ? artists[0] : artists.length ? "Various" : null };
  }).sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.title.localeCompare(b.title));
  for (const list of albumTracks.values()) list.sort((a, b) => (a.track ?? 1e9) - (b.track ?? 1e9) || a.song.title.localeCompare(b.song.title));

  // Lyrics cleared for display only (the download asks for nothing else)
  for (const l of read<{ song_id: number; steps: LyricStep[] }>("lyrics")) {
    const s = songById.get(l.song_id);
    if (s) s.lyrics = l.steps;
  }

  // About page entries
  const info: InfoEntry[] = read<RawInfo>("info").map((i) => ({
    id: Number(i.id), kind: i.kind, sort: Number(i.sort_order ?? 0), yearLabel: i.year_label, title: i.title, subtitle: i.subtitle,
    body: i.body, url: i.url, urlLabel: i.url_label, status: i.status || null,
    icon: i.kind !== "source_site" ? null : keyOfName(i.title) || (i.url ? keyOfHost(hostOf(i.url)) : null),
  })).sort((a, b) => a.sort - b.sort);

  // Featured passages (By Bible) and whole-book links (book pages, e.g. a Spotify playlist of the book)
  const featured = read<{ ord: number; reference: string; bible_book: string; quote: string | null; song_count: number }>("featured")
    .map((f) => ({ reference: f.reference, book: f.bible_book, quote: f.quote, count: Number(f.song_count) || 0 }));
  const bookLinks = new Map<number, { title: string; type: string; source: string; url: string; icon: string }[]>();
  for (const l of read<{ book_id: number; title: string; link_type: string; source: string; external_link: string }>("book_links")) {
    if (!l.external_link) continue;
    const list = bookLinks.get(l.book_id) || []; list.push({ title: l.title, type: l.link_type, source: l.source, url: l.external_link, icon: sourceKey(l.source, l.external_link) }); bookLinks.set(l.book_id, list);
  }

  // Most popular first.
  const popularAlbums = read<{ album_id: number; pos: number }>("popular_albums").sort((a, b) => a.pos - b.pos)
    .map((p) => albums.find((a) => a.id === p.album_id)).filter((a): a is Album => !!a);

  // Each book's most popular songs, in order, for the preview on the Home shelf.
  const bookPopular = new Map<string, Song[]>();
  for (const p of read<{ book: string; song_id: number; pos: number }>("book_popular").sort((a, b) => a.pos - b.pos)) {
    const s = songById.get(p.song_id);
    if (s) bookPopular.set(p.book, [...(bookPopular.get(p.book) || []), s]);
  }

  return {
    featured, bookLinks, popularAlbums, bookPopular,
    books, songs, songById, songBySlug: new Map(songs.map((s) => [s.slug, s])), byChapter, chapters, chapterBySlug,
    persons, personSongs, albums, albumTracks, info,
  };
}

let cache: ReturnType<typeof load> | null = null;
export const db = () => (cache ??= load());

/** The sites a song can be heard on. Lyrics and sheet music are left out, as on the Bubble site. */
const sourcesOf = (s: Song) => orderKeys(s.resources.filter((r) => r.section === "Listen").map((r) => r.icon));

export function toCard(s: Song): Card {
  return { id: s.id, slug: s.slug, title: s.title, firstLine: s.firstLine, label: s.label, color: s.color, image: s.image, playUrl: s.playUrl, composers: s.composers.join(", "), sources: sourcesOf(s) };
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

/** Books offered for browsing. v_books_home leaves out superseded books ("Books".reference_only, e.g. the
 *  Blue Hymn Book): their pages still exist, reached from the songs that cite their numbers. */
export const listedBooks = () => shelf().filter((b) => b.listed);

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
  const { persons, albums } = db();
  return ["/", "/songs", "/search", "/bible", "/about", "/privacy", "/playlists", "/albums", "/composers",
    ...albums.map((a) => `/albums/${a.slug}`), ...persons.map((p) => `/composers/${p.slug}`), ...shelf().map((b) => `/books/${b.key}`), ...chapters.map((c) => `/bible/${refSlug(c)}`), ...songs.map((s) => `/song/${s.slug}`)];
}
