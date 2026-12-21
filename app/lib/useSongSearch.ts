// Song search used by the search pop-up and the big search bar on Home.
// Results come first from the index saved on the phone (instant, works with no signal), then from the
// database search (spelling mistakes, synonyms such as "memorial"), which replaces them when it answers.
import { useEffect, useState } from "react";
import { rpc } from "./supabase";
import { loadIndex, searchLocal, type Hit, type Index } from "./localSearch";

export type BookHit = { key: string; title: string; short: string };

export function useSongSearch(q: string) {
  const [index, setIndex] = useState<Index | null>(null);
  const [server, setServer] = useState<{ q: string; hits: Hit[] } | null>(null);
  const [pending, setPending] = useState(false);
  useEffect(() => { loadIndex().then(setIndex); }, []);

  const term = q.trim();
  useEffect(() => {
    if (!term) { setServer(null); setPending(false); return; }
    const ac = new AbortController();
    setPending(true);
    const t = setTimeout(async () => {
      try {
        const hits = await rpc<Hit[]>("cm_search_songs_v3", { p_q: term, p_limit: "30" }, ac.signal);
        setServer({ q: term, hits });
      } catch { /* keep the phone's results */ }
      if (!ac.signal.aborted) setPending(false);
    }, 300);
    return () => { clearTimeout(t); ac.abort(); };
  }, [term]);

  const local = index && term ? searchLocal(index, term) : { hits: [] as Hit[], books: [] as BookHit[] };
  // Prefer the database's answer for this exact text once it has one, unless it found nothing the phone did.
  const useServer = server && server.q === term && (server.hits.length > 0 || local.hits.length === 0);
  const hits = useServer ? server!.hits : local.hits;
  return {
    term,
    books: local.books,
    hits,
    main: hits.filter((h) => !String(h.match_kind || "").startsWith("lyric")),
    other: hits.filter((h) => String(h.match_kind || "").startsWith("lyric")),
    searching: !!term && !index && !server,
    nothing: !!term && hits.length === 0 && local.books.length === 0 && !pending && !!(index || server),
  };
}
