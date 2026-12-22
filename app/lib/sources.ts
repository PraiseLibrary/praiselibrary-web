// The sites resources come from, and the small icon shown for each. Shared by the pages and by
// scripts/fetch-data.mjs, which downloads every icon into the site once a day (public/icons/sources/),
// so visitors' browsers never have to ask Google or the source sites for them and they work offline.
type Source = { name: string; hosts: string[]; icon?: string };

// Icons are shown in this order.
export const SOURCES: Record<string, Source> = {
  youtube: { name: "YouTube", hosts: ["youtube.com", "youtu.be"] },
  spotify: { name: "Spotify", hosts: ["spotify.com"] },
  applemusic: { name: "Apple Music", hosts: ["music.apple.com", "itunes.apple.com"] },
  bandcamp: { name: "Bandcamp", hosts: ["bandcamp.com"] },
  vimeo: { name: "Vimeo", hosts: ["vimeo.com"] },
  worshipbook: { name: "The Worship Book", hosts: ["theworshipbook.com"], icon: "https://ibzmbmaqdpexgcsplesk.supabase.co/storage/v1/object/public/site-images/icons/theworshipbook.png" },
  seventhday: { name: "The Seventh Day", hosts: ["theseventhday.com.au"], icon: "https://ibzmbmaqdpexgcsplesk.supabase.co/storage/v1/object/public/site-images/icons/theseventhday.png" },
  christadelphianmusic: { name: "christadelphianmusic.org", hosts: ["christadelphianmusic.org"] },
  jehoshaphat: { name: "Jehoshaphat Music", hosts: ["jehoshaphatmusic.com"] },
  // Google's icon service gives its general "G" for Drive, so the Drive icon is named here.
  drive: { name: "Google Drive", hosts: ["drive.google.com", "docs.google.com", "google.com"], icon: "https://ssl.gstatic.com/images/branding/product/2x/drive_2020q4_48dp.png" },
};

export const hostOf = (link: string) => { try { return new URL(link).hostname.replace(/^www\./, ""); } catch { return ""; } };

/** A source's short key from a web host. A site not listed above uses its host, so new ones work by themselves. */
export function keyOfHost(host: string): string {
  const h = host.trim().toLowerCase().replace(/^www\./, "");
  for (const [key, s] of Object.entries(SOURCES)) if (s.hosts.some((x) => h === x || h.endsWith(`.${x}`))) return key;
  return h;
}
/** From a resource: The Worship Book's own files are kept on Google Drive, so the source's name decides those. */
export function sourceKey(source: string | null | undefined, link: string | null | undefined): string {
  if (source?.includes("The Worship Book")) return "worshipbook";
  return keyOfHost(hostOf(link || ""));
}
/** From a source's name alone (playlist items). */
export const keyOfName = (name: string) => Object.entries(SOURCES).find(([, s]) => s.name === name)?.[0] || "";
export const sourceName = (key: string) => SOURCES[key]?.name || key;

/** Where to get a source's icon, best first. */
export function iconAddresses(key: string): string[] {
  const s = SOURCES[key];
  const service = `https://www.google.com/s2/favicons?sz=64&domain_url=https://${s ? (key === "spotify" ? "open.spotify.com" : s.hosts[0]) : key}`;
  return s?.icon ? [s.icon, service] : [service];
}
/** Distinct keys in the order above, so a song's icons look the same on every list. */
export const orderKeys = (keys: string[]) => {
  const all = Object.keys(SOURCES), rank = (k: string) => { const i = all.indexOf(k); return i < 0 ? all.length : i; };
  return [...new Set(keys.filter(Boolean))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
};
