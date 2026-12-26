// The eight topics on Home ("What do you want to sing about?"), in the order they are shown (Josh, 26 Dec 2026).
// Each opens All songs filtered by an existing theme. A topic with no theme of its own yet opens a search instead,
// as does any topic whose theme has no songs.
// Pictures are public/topics/<slug>.webp (374 x 340, see-through background, painted for a cream tile).
// The December 2026 ones are computer-made placeholders: replace each file, keeping its name, when the painting arrives.
export type Topic = { slug: string; name: string; theme?: string; search: string };
export const TOPICS: Topic[] = [
  { slug: "praise", name: "Praise", theme: "Praise & Worship", search: "praise" },
  { slug: "kingdom", name: "The Kingdom", theme: "Prophecy & Kingdom", search: "kingdom" },
  { slug: "prayer", name: "Prayer", theme: "Prayer", search: "prayer" },
  { slug: "comfort", name: "Comfort", theme: "Encouragement", search: "comfort" },
  { slug: "remembrance", name: "Remembrance", theme: "Remembrance", search: "remember" },
  { slug: "baptism", name: "Baptism & New Life", theme: "Baptism & New Life", search: "baptism" },
  { slug: "thanksgiving", name: "Thanksgiving", theme: "Gratitude", search: "thanks" },
  { slug: "morning-evening", name: "Morning & Evening", search: "morning" },
];

/** Where a topic goes, given how many songs each theme has. */
export function topicLink(t: Topic, songsPerTheme: Map<string, number>): string {
  return t.theme && songsPerTheme.get(t.theme)
    ? `/songs/?theme=${encodeURIComponent(t.theme)}`
    : `/search/?q=${encodeURIComponent(t.search)}`;
}
