// Takes a playlist to Spotify or Apple Music by way of the clipboard. A "save to my account" button
// isn't open to a site of this size (Spotify), or needs a paid developer account (Apple Music).
import { useEffect, useState } from "react";
import type { ExportEntry } from "../lib/exportData";
import type { PList } from "../lib/playlists";

type Data = Record<string, ExportEntry>;
type Kind = "spotify" | "list";
type Result = { kind: Kind; text: string; count: number; total: number; missing: string[]; copied: boolean };

export function ExportPlaylist({ list }: { list: PList }) {
  // Fetched ahead of the tap: phones only allow copying during the tap itself.
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}playlist-export.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => setResult(null), [list.id, list.s.length]);

  if (!list.s.length) return null;

  const copy = async (kind: Kind) => {
    if (!data) return;
    const lines = new Set<string>(), missing = new Set<string>(), songs = new Set<number>(), found = new Set<number>();
    for (const it of list.s) {
      songs.add(it.s);
      const e = data[it.s];
      const track = e && ((it.r && e.r?.[it.r]) || e.s);
      const line = kind === "spotify" ? track && `spotify:track:${track}` : e?.n;
      if (line) { lines.add(line); found.add(it.s); } else missing.add(it.ti || "Song");
    }
    const text = [...lines].join("\n");
    let copied = false;
    if (text) { try { await navigator.clipboard.writeText(text); copied = true; } catch {} }
    setResult({ kind, text, count: found.size, total: songs.size, missing: [...missing], copied });
  };

  return (
    <div className="export">
      <h3>Take it to Spotify or Apple Music</h3>
      <p className="actions">
        <button type="button" className="btn" disabled={!data} onClick={() => copy("spotify")}>Copy for Spotify</button>
        <button type="button" className="btn" disabled={!data} onClick={() => copy("list")}>Copy song list</button>
      </p>
      {failed && <p className="muted small">This needs a connection. Please try again when you're online.</p>}
      {result && (
        <div role="status" className="small">
          {!result.text ? (
            <p>None of these songs has a {result.kind === "spotify" ? "Spotify" : "Spotify, Apple Music or Bandcamp"} recording yet.</p>
          ) : (
            <>
              <p><strong>{result.copied ? "Copied" : "Ready to copy"}: {result.count} of {result.total} song{result.total === 1 ? "" : "s"}.</strong></p>
              {result.kind === "spotify" ? (
                <p>In the Spotify app on a computer, make a new playlist, click in its empty space and press Ctrl+V (⌘V on a Mac). This won't work in the phone app.</p>
              ) : (
                <p>
                  Paste the list into TuneMyMusic, sign in there and check its matches:{" "}
                  <a href="https://www.tunemymusic.com/transfer/freetext-to-apple-music" target="_blank" rel="noopener">to Apple Music</a> ·{" "}
                  <a href="https://www.tunemymusic.com/transfer/freetext-to-spotify" target="_blank" rel="noopener">to Spotify</a>
                </p>
              )}
              <textarea className="input" readOnly rows={Math.min(6, result.text.split("\n").length)} value={result.text} aria-label="Copied text" onFocus={(e) => e.target.select()} />
            </>
          )}
          {result.missing.length > 0 && <p className="muted">Left out (no release found): {result.missing.join(", ")}.</p>}
        </div>
      )}
    </div>
  );
}
