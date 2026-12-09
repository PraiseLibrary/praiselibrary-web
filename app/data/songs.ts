// Test 1 data: a snapshot of three songs taken from Supabase (v_song_cards and v_song_resources)
// on 9 Dec 2026. Between them they cover YouTube, Vimeo, Spotify, Bandcamp, Google Drive and
// direct MP3 files. Step 2 of the migration replaces this with a build-time fetch from Supabase.
import raw from "./test-songs.json";

export type Resource = {
  id: number;
  source: string;
  type: string;
  title: string;
  artist: string | null;
  link: string;
  embed: string | null;
  image: string | null;
  section: string;
};

export type Song = {
  id: number;
  title: string;
  slug: string;
  first_line: string | null;
  composers: string | null;
  themes: string | null;
  bible_references: string | null;
  book_label: string | null;
  book_color: string | null;
  resources: Resource[];
};

export const songs = raw as Song[];

export function songBySlug(slug: string | undefined) {
  return songs.find((s) => s.slug === slug);
}

export function songCards() {
  return songs.map(({ resources, ...card }) => ({
    ...card,
    playable: resources.filter((r) => r.embed).length,
  }));
}
