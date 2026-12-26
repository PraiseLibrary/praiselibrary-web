// Downloads the public song data from Supabase into data/cache/*.json before each build.
// Runs in GitHub Actions (Claude's workspace can't reach Supabase; it tests with data/fixture/).
// Only public, read-only views are used, with the publishable key from app/config.ts.
import { mkdir, readFile, writeFile, cp } from "node:fs/promises";
import { iconAddresses, hostOf, keyOfHost, keyOfName, sourceKey } from "../app/lib/sources.ts";
import { SUPABASE_URL, SUPABASE_KEY } from "../app/config.ts";

const OUT = "data/cache";
const ICONS = "public/icons/sources"; // not in the repository: downloaded for each build
export const QUERIES = {
  books: "Books?select=id,title,short_name,description,publisher,publish_date,website,image_url,color,buy_note,buy_label,buy_url,buy_url_au&order=id",
  books_home: "v_books_home?select=id,key,sort_order,spine_color,spine_ink&order=id",
  songs: "v_songs_full?select=id,slug,title,alternate_title,first_line,year_written,description,composers,lyricists,themes,bible_references,copyright_notes,key&status=eq.published&order=id",
  song_books: "Song%20Books?select=song_id,book_id,song_number,page_number&order=id",
  resources: "v_song_resources?select=resource_id,song_id,source,resource_type,title,artist_name,channel_name,external_link,embed_url,embed_blocked,image_url,album_title,section,section_rank,type_rank,source_rank&order=resource_id",
  cards: "v_song_cards?select=id,book_label,book_color,has_playable,play_embed_url,primary_reference&order=id",
  contributors: "Song%20Contributors?select=song_id,person_id,contribution_type&order=id",
  people: "People?select=id,full_name,kind,biography,location,website&order=id",
  albums: "Albums?select=id,title,album_type,year,description,label,spotify_url,cover_image_url,website&order=id",
  song_albums: "v_song_albums?select=song_id,album_id,track_number,track_label,artist",
  featured: "v_featured_passages?select=ord,reference,bible_book,quote,song_count&order=ord",
  book_links: "v_collection_links?select=book_id,title,link_type,source,external_link&target_type=eq.book&approval_status=eq.approved&order=book_id,link_type,title",
  info: "v_info_entries?select=id,kind,sort_order,year_label,title,subtitle,body,url,url_label,status&order=kind,sort_order",
};

async function rpc(fn, body, select = "") {
  // The free-plan database can cancel a query when it is waking up (HTTP 5xx), so try a few times.
  for (let tries = 1; ; tries++) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}${select ? `?select=${select}` : ""}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) return res.json();
    const text = await res.text();
    if (res.status < 500 || tries >= 4) throw new Error(`${fn}: ${res.status} ${text}`);
    await new Promise((r) => setTimeout(r, 2000 * tries));
  }
}

async function fetchAll(path) {
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const sep = path.includes("?") ? "&" : "?";
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}${sep}limit=1000&offset=${offset}`, {
      headers: { apikey: SUPABASE_KEY },
    });
    if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
    const page = await res.json();
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

await mkdir(OUT, { recursive: true });
if (process.argv.includes("--fixture")) {
  await cp("data/fixture", OUT, { recursive: true });
  console.log("Using data/fixture (offline sample)");
} else {
  for (const [name, q] of Object.entries(QUERIES)) {
    const rows = await fetchAll(q);
    await writeFile(`${OUT}/${name}.json`, JSON.stringify(rows));
    console.log(`${name}: ${rows.length} rows`);
  }
  // Artwork: the picture the database (and the Bubble site) uses for each song. Album art first, then the
  // song book's cover, and a YouTube or Vimeo still only when there is neither.
  const art = [];
  for (let offset = 0; ; offset += 200) {
    const page = await rpc("cm_search_songs_v3", { p_sort: "title", p_limit: "200", p_offset: String(offset) }, "id,image_url");
    art.push(...page);
    if (page.length < 200) break;
  }
  await writeFile(`${OUT}/art.json`, JSON.stringify(art));
  console.log(`art: ${art.filter((a) => a.image_url).length} of ${art.length} songs have a picture`);
  // Popular albums, most popular first (ids only: play counts are private).
  const popular = await rpc("cm_popular_albums", { p_limit: 10 });
  await writeFile(`${OUT}/popular_albums.json`, JSON.stringify(popular));
  console.log(`popular_albums: ${popular.length}`);
  // Each book's most popular songs, for the preview on the Home shelf (order only: play counts are private).
  const bookPopular = [];
  for (const { key } of JSON.parse(await readFile(`${OUT}/books_home.json`, "utf8"))) {
    const top = await rpc("cm_search_songs_v3", { p_books: key, p_sort: "pop", p_limit: "5" }, "id");
    top.forEach((s, i) => bookPopular.push({ book: key, song_id: s.id, pos: i + 1 }));
  }
  await writeFile(`${OUT}/book_popular.json`, JSON.stringify(bookPopular));
  console.log(`book_popular: ${bookPopular.length}`);
  // Lyrics: only songs cleared for display (copyright), one call each.
  const cleared = await rpc("cm_lyrics_cleared_songs", {});
  const lyrics = [];
  for (const { song_id } of cleared) {
    const l = await rpc("cm_song_lyrics", { p_song_id: String(song_id) });
    if (l && l.steps && l.steps.length) lyrics.push({ song_id, steps: l.steps });
  }
  await writeFile(`${OUT}/lyrics.json`, JSON.stringify(lyrics));
  console.log(`lyrics: ${lyrics.length} songs cleared for display`);
  await sourceIcons();
}

/** One icon per source site, saved into the site itself. report.json lists what came back for each. */
async function sourceIcons() {
  const load = async (n) => JSON.parse(await readFile(`${OUT}/${n}.json`, "utf8"));
  const keys = new Set();
  for (const r of await load("resources")) if (r.external_link) keys.add(sourceKey(r.source, r.external_link));
  for (const l of await load("book_links")) if (l.external_link) keys.add(sourceKey(l.source, l.external_link));
  for (const i of await load("info")) if (i.kind === "source_site") keys.add(keyOfName(i.title) || keyOfHost(hostOf(i.url || "")));
  for (const a of await load("albums")) for (const u of [a.spotify_url, a.website]) if (u) keys.add(keyOfHost(hostOf(u)));
  keys.delete("");
  await mkdir(ICONS, { recursive: true });
  const report = {};
  for (const key of [...keys].sort()) {
    if (!/^[a-z0-9.-]+$/.test(key)) continue; // it becomes a file name
    let spare = null; // Google sends a plain globe with "404" for sites that have no icon; better than a gap
    for (const url of iconAddresses(key)) {
      for (let tries = 1; tries <= 3; tries++) {
        try {
          const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
          const body = Buffer.from(await res.arrayBuffer());
          const png = body.length > 24 && body.readUInt32BE(0) === 0x89504e47;
          const got = { status: res.status, type: res.headers.get("content-type"), bytes: body.length, size: png ? `${body.readUInt32BE(16)}x${body.readUInt32BE(20)}` : null, from: new URL(url).hostname };
          const image = png || /^image\//.test(got.type || "");
          if (image && res.ok) { await writeFile(`${ICONS}/${key}.png`, body); report[key] = got; break; }
          if (image) spare ??= { body, got };
          if (res.status < 500) break;
        } catch { /* try again */ }
        await new Promise((r) => setTimeout(r, 1000 * tries));
      }
      if (report[key]) break;
    }
    if (!report[key] && spare) { await writeFile(`${ICONS}/${key}.png`, spare.body); report[key] = spare.got; }
    report[key] ??= { status: "missing" };
    console.log(`icon ${key}: ${JSON.stringify(report[key])}`);
  }
  await writeFile(`${ICONS}/report.json`, JSON.stringify(report, null, 1));
}
