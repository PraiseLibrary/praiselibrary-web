// Which recording a playlist plays for a "whole song" item. Only sung recordings are chosen (official
// recordings and videos). Backing, piano-only, instrumental and vocal-part tracks are never picked
// (someone can still add one of those to a playlist by itself, and it plays as chosen).
// Used at build time by scripts/postbuild.mjs, so it must stay plain TypeScript with no imports.

// Best first. The first four report when a song ends, so the next one starts by itself.
const HOSTS: [RegExp, number][] = [
  [/\.(mp3|m4a|wav|ogg|aac)(\?|$)/i, 0], // plain audio: no adverts, carries on with the phone locked
  [/vimeo\.com/i, 1], // no adverts, and most of the library's videos
  [/soundcloud\.com/i, 2],
  [/youtube\.com|youtu\.be/i, 3], // may play an advert first, which a website can't turn off
  [/drive\.google\.com/i, 4], // full song, but Next has to be tapped
  [/bandcamp\.com/i, 5], // full song, but Play and Next have to be tapped
  [/spotify\.com/i, 6], // 30-second preview unless signed in
  [/music\.apple\.com/i, 7],
];
const PREVIEW = 6;
// A song with none of these can't be added to a playlist as a whole song. On the same site, the first wins.
export const PLAYLIST_TYPES = ["Official Recording", "Video"];

type Recording = { resource_id: number; song_id: number; resource_type: string | null; embed_url: string | null; embed_blocked: boolean | null; section: string | null; source_rank: number | null };

const hostRank = (url: string) => HOSTS.find(([re]) => re.test(url))?.[1] ?? PREVIEW - 0.5;
// A full song beats a preview, then the best site (order above), then an official recording beats a video.
const score = (r: Recording) => {
  const host = hostRank(r.embed_url!);
  const type = PLAYLIST_TYPES.indexOf(r.resource_type!);
  return (host >= PREVIEW ? 1000 : 0) + host * 100 + type * 10 + Math.min(r.source_rank ?? 9, 9);
};

/** song id → [play address, resource id] */
export function playlistPicks(recordings: Recording[]): Record<number, [string, number]> {
  const best: Record<number, [number, Recording]> = {};
  for (const r of recordings) {
    if (r.section !== "Listen" || !r.embed_url || r.embed_blocked || !PLAYLIST_TYPES.includes(r.resource_type || "")) continue;
    const s = score(r), had = best[r.song_id];
    if (!had || s < had[0] || (s === had[0] && r.resource_id < had[1].resource_id)) best[r.song_id] = [s, r];
  }
  return Object.fromEntries(Object.entries(best).map(([id, [, r]]) => [id, [r.embed_url!, r.resource_id]]));
}
