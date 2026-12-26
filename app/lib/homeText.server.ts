// Reads content/home.txt (the Home page wording Josh edits in GitHub) at build time.
// Lines are "Label: words". A missing label falls back to the default below; an empty value hides the text.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const HOME_TEXT_DEFAULTS = {
  "Stats line": "{songs} songs · {composers} composers · {references} Bible references",
  "Headline": "Search for the next song.",
  "Subheading": "",
  "Search placeholder": "Search title, first line, number (Green 141), composer or passage",
  "Search examples": "Green 141, Psalm 23, Abide with me, Lord's Prayer",
  "Search examples label": "Try",
  "Verse": "Let the word of Christ dwell in you richly … singing with grace in your hearts to the Lord.",
  "Verse reference": "Colossians 3:16",
  "Song for the day title": "Song for the day",
  "Play button": "Play",
  "Another song button": "Another song",
  "Open song button": "Open song",
  "Books title": "Worship books",
  "Books link": "All {songs} songs",
  "Book preview title": "Most popular",
  "Book preview link": "Open the whole book",
  "Topics title": "What do you want to sing about?",
  "Popular albums title": "Popular albums",
  "Popular albums link": "All albums",
  "Recently added title": "Recently added",
  "Recently added link": "See all additions",
  "Popular title": "Popular",
  "Popular link": "See all songs",
  "Questions title": "Questions",
};
export type HomeTextKey = keyof typeof HOME_TEXT_DEFAULTS;
export type HomeText = Record<HomeTextKey, string>;

export function homeText(counts: Record<string, number>): HomeText {
  const out = { ...HOME_TEXT_DEFAULTS } as HomeText;
  const file = join(process.cwd(), "content", "home.txt");
  if (existsSync(file)) {
    for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const i = line.indexOf(":");
      if (i < 0) continue;
      const key = line.slice(0, i).trim().toLowerCase();
      const match = (Object.keys(HOME_TEXT_DEFAULTS) as HomeTextKey[]).find((k) => k.toLowerCase() === key);
      if (match) out[match] = line.slice(i + 1).trim();
      else console.warn(`content/home.txt: unknown label "${line.slice(0, i).trim()}" (ignored)`);
    }
  }
  for (const k of Object.keys(out) as HomeTextKey[]) {
    out[k] = out[k].replace(/\{(\w+)\}/g, (m, name) => (name in counts ? counts[name].toLocaleString("en-AU") : m));
  }
  return out;
}
