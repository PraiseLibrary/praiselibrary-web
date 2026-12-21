import { useEffect } from "react";
import { useLoaderData, useLocation, useNavigate } from "react-router";
import { db, shelf, toCard } from "../data/db.server";
import { homeText } from "../lib/homeText.server";
import { NOINDEX } from "../site";
import { useHydrated } from "../lib/hydrated";
import { Layout1, Layout2, Layout3, Layout4, type HomeData } from "../components/HomeDesigns";
import { useState } from "react";
import { seo } from "../lib/seo";
import { SITE_URL } from "../site";
import { CONTACT } from "../config";
import { JsonLd } from "../components/JsonLd";

export function loader() {
  const { songs } = db();
  const resources = songs.reduce((n, s) => n + s.resources.length, 0);
  const books = shelf().map(({ key, title, short, spine, spineInk, count, year }) => ({ key, title, short, spine, spineInk, count, year }));
  // Song for the Day: chosen when the site is built each morning (Adelaide date), from playable songs
  // with a Bible reference, in an order that changes daily. "Another song" steps through the rest.
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Adelaide" });
  let seed = [...today].reduce((h, ch) => (Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0), 2166136261);
  const rand = () => ((seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296);
  const pool = songs.filter((s) => s.playUrl && s.refs.length && s.books.length);
  const daily: ReturnType<typeof toCard>[] = [];
  const used = new Set<number>();
  while (daily.length < Math.min(12, pool.length)) {
    const s = pool[Math.floor(rand() * pool.length)];
    if (!used.has(s.id)) { used.add(s.id); daily.push({ ...toCard(s), refs: s.refs.slice(0, 2).join(", ") } as ReturnType<typeof toCard>); }
  }
  // Newest songs, for "Recently added" when the database can't be reached.
  const newest = [...songs].sort((a, b) => b.id - a.id).slice(0, 12).map(toCard);
  // Wording from content/home.txt (Josh edits it in GitHub), with the live counts filled in.
  const counts = {
    songs: songs.length,
    composers: new Set(songs.flatMap((s) => s.composers)).size,
    references: new Set(songs.flatMap((s) => s.refs)).size,
    resources,
  };
  return { count: songs.length, resources, books, daily, newest, text: homeText(counts) };
}

const faq = (count: number, resources: number): [string, string][] => [
  ["What is Praise Library?", `Praise Library is a free online library of Christadelphian song resources. It lists ${count} songs from the Green Hymn Book and the Purple, Orange and Blue Worship Books, with ${resources.toLocaleString("en")} links to recordings, videos, backing tracks, piano-only tracks, sheet music and lyrics.`],
  ["Where can I find backing tracks for the Christadelphian Hymn Book?", "Each hymn page lists the backing tracks, piano accompaniments and recordings available for that hymn, with links to where they are hosted. Search by hymn number (for example Green 141) or open the Green Hymn Book."],
  ["Is Praise Library free?", "Yes. Anyone can use it without an account. The site links to resources hosted by their owners on YouTube, Vimeo, Spotify, Bandcamp, Google Drive and other sites; it does not host audio itself."],
  ["Can I find songs by Bible passage?", "Yes. Every song lists the Bible chapters it draws on, and you can browse songs by Bible chapter, which helps when choosing songs to match a reading or exhortation."],
  ["Who runs Praise Library?", `It is a community project for Christadelphian ecclesias, youth groups and families. Contact ${CONTACT} to suggest a resource or report a problem.`],
];

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  const n = loaderData?.count ?? 0;
  return seo({
    title: "Praise Library – Christadelphian hymns, worship songs and resources",
    description: `Free library of ${n} Christadelphian hymns and worship songs (Green Hymn Book, Purple, Orange and Blue Worship Books) with recordings, backing tracks, sheet music, lyrics and Bible references.`,
    path: "/",
  });
}

type Design = "1" | "2" | "3" | "4";
const EDIT_TEXT = "https://github.com/PraiseLibrary/praiselibrary-web/edit/main/content/home.txt";

export default function Home() {
  const data = useLoaderData<typeof loader>();
  const { count, resources } = data;
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const location = useLocation();
  const [design, setDesign] = useState<Design>("1");
  // Preview only: try the four layouts with ?home=1|2|3|4 (remembered on this device).
  useEffect(() => {
    if (!NOINDEX) return;
    const q = new URLSearchParams(location.search).get("home");
    let v = q;
    try { if (q) localStorage.setItem("pl_home_layout", q); else v = localStorage.getItem("pl_home_layout"); } catch { /* */ }
    if (v && "1234".includes(v) && v.length === 1) setDesign(v as Design);
  }, [location.search]);
  const qa = faq(count, resources);

  // Old Bubble addresses (praiselibrary.com/?view=detail&song=123 and friends) land here after cutover.
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const view = p.get("view");
    if (!view) return;
    const go = (to: string) => navigate(to, { replace: true });
    if (view === "detail" && p.get("song")) {
      fetch(`${import.meta.env.BASE_URL}song-ids.json`).then((r) => r.json()).then((ids: Record<string, string>) => {
        const slug = ids[p.get("song")!];
        go(slug ? `/song/${slug}` : "/songs");
      }).catch(() => go("/songs"));
    } else if (view === "book" && p.get("coll")) go(`/books/${p.get("coll")}`);
    else if (view === "bible") go("/bible");
    else if (view === "browse") go("/songs");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <JsonLd
        data={[
          { "@context": "https://schema.org", "@type": "WebSite", name: "Praise Library", alternateName: "Christadelphian Song Resources", url: SITE_URL + "/" },
          { "@context": "https://schema.org", "@type": "Organization", name: "Praise Library", url: SITE_URL + "/", email: CONTACT },
          { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
        ]}
      />
      {NOINDEX && hydrated && (
        <div className="homepick" role="group" aria-label="Preview: home page layout">
          <span>Layout</span>
          {(["1", "2", "3", "4"] as Design[]).map((k) => (
            <button key={k} type="button" aria-pressed={design === k} onClick={() => { setDesign(k); try { localStorage.setItem("pl_home_layout", k); } catch { /* */ } }}>{k}</button>
          ))}
          <a className="homepick-edit" href={EDIT_TEXT} target="_blank" rel="noopener">Edit Home text</a>
        </div>
      )}
      {(() => {
        const d = data as HomeData;
        const faqBlock = (
          <section className="faq quiet">
            {d.text["Questions title"] && <h2>{d.text["Questions title"]}</h2>}
            {qa.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </section>
        );
        return design === "1" ? <Layout1 d={d} faq={faqBlock} /> : design === "2" ? <Layout2 d={d} faq={faqBlock} /> : design === "3" ? <Layout3 d={d} faq={faqBlock} /> : <Layout4 d={d} faq={faqBlock} />;
      })()}
    </>
  );
}
