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
