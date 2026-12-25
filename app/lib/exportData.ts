// What each song is called on the streaming services, for "Copy for Spotify" and "Copy song list".
// Built by scripts/postbuild.mjs, so it must stay plain TypeScript with no imports.

type Recording = { resource_id: number; song_id: number; source_rank: number | null; title: string | null; artist_name: string | null; external_link: string | null };
type SongName = { id: number; title: string; composers: string | null };
type AlbumArtist = { song_id: number; artist: string | null };

/** n: "Artist - Title" · s: the song's Spotify track · r: Spotify track by resource id */
export type ExportEntry = { n: string; s?: string; r?: Record<number, string> };

const RELEASE = /spotify\.com|music\.apple\.com|bandcamp\.com/i;
const SPOTIFY_TRACK = /open\.spotify\.com\/(?:intl-[\w-]+\/)?(?:embed\/)?track\/([A-Za-z0-9]{22})/i;
const BOOK_LABEL = /\s*\((?:orange|blue|purple|green)[^)]*\)\s*$/i;
// Bandcamp names are sometimes web handles ("stephtappouras"), which no other service would recognise.
const realName = (a: string | null) => (a && !/^[a-z0-9_-]+$/.test(a) ? a : "");
// Apple Music's names are the most reliable, then Spotify's, then Bandcamp's.
const trust = (link: string) => (/apple/i.test(link) ? 0 : /spotify/i.test(link) ? 1 : 2);

export function exportData(recordings: Recording[], songs: SongName[], albums: AlbumArtist[]): Record<number, ExportEntry> {
  const released = recordings
    .filter((r) => r.external_link && RELEASE.test(r.external_link))
    .sort((a, b) => trust(a.external_link!) - trust(b.external_link!) || (a.source_rank ?? 9) - (b.source_rank ?? 9) || a.resource_id - b.resource_id);
  const bySong = new Map<number, Recording[]>();
  for (const r of released) bySong.set(r.song_id, [...(bySong.get(r.song_id) || []), r]);
  const albumArtist = new Map(albums.filter((a) => a.artist).map((a) => [a.song_id, a.artist!]));

  const out: Record<number, ExportEntry> = {};
  for (const song of songs) {
    const list = bySong.get(song.id);
    if (!list) continue;
    const artist = list.map((r) => realName(r.artist_name)).find(Boolean) || albumArtist.get(song.id) || song.composers || "";
    const title = (list[0].title || song.title).replace(BOOK_LABEL, "");
    const entry: ExportEntry = { n: artist ? `${artist} - ${title}` : title };
    for (const r of list) {
      const track = r.external_link!.match(SPOTIFY_TRACK)?.[1];
      if (!track) continue;
      entry.s ??= track;
      (entry.r ??= {})[r.resource_id] = track;
    }
    out[song.id] = entry;
  }
  return out;
}
