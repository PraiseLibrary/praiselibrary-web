// Small helpers shared by the pages and the build scripts (keep this file plain: no React, no imports).

/** "a, b , c" -> ["a","b","c"] */
export function list(s: string | null | undefined): string[] {
  return String(s ?? "").split(",").map((x) => x.trim()).filter(Boolean);
}

/** "Psalm 23:1-4" -> "Psalm 23" */
export function chapterOf(ref: string): string {
  return ref.replace(/:.*$/, "").trim();
}

/** "1 Corinthians 13" -> "1-corinthians-13" (same as the old song site, so addresses don't change) */
export function refSlug(ref: string): string {
  return ref.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Book address key, same rule as the old song site: short name, else title. */
export function bookKey(b: { short_name?: string | null; title: string }): string {
  return String((b.short_name || "").trim() || b.title).trim().replace(/[^A-Za-z0-9]+/g, "-").toLowerCase();
}

export function trimText(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
}

/** First line without trailing punctuation, for comparisons and headings. */
export function cleanLine(s: string | null | undefined): string {
  return String(s ?? "").replace(/[,;:.]+$/, "").trim();
}

export const TYPE_LABEL: Record<string, string> = {
  "Official Recording": "Recordings",
  Video: "Videos",
  "Backing Track": "Backing tracks",
  "Piano Only Track": "Piano-only tracks",
  Instrumental: "Instrumentals",
  "Vocal Parts": "Vocal parts",
  "Sheet Music": "Sheet music",
  Lyrics: "Lyrics",
};

/** Bible books in canon order (names as stored in the database; "Psalm" is singular there). */
export const CANON = ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalm", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon", "Song of Songs", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi", "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation"];
/** "Psalm 23:1" -> "Psalm" */
export const bibleBookOf = (ref: string) => chapterOf(ref).replace(/\s+\d+$/, "");
/** Sort key for a chapter such as "Psalm 23": canon position, then chapter number. */
export function chapterOrder(ch: string): [number, number] {
  const i = CANON.indexOf(bibleBookOf(ch));
  return [i < 0 ? 999 : i, Number((ch.match(/(\d+)$/) || [])[1] || 0)];
}
