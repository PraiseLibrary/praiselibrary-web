import { useEffect } from "react";
import { Link, useLoaderData, useLocation, useNavigate } from "react-router";
import { TYPE_LABEL } from "../lib/format";
import { db, shelf, toCard } from "../data/db.server";
import { seo } from "../lib/seo";
import { SITE_URL } from "../site";
import { CONTACT } from "../config";
import { SongRow } from "../components/SongRow";
import { JsonLd } from "../components/JsonLd";
import { HomeLists, Readings, RecentlyViewed } from "../components/Live";
import { SongForTheDay } from "../components/SongForTheDay";

const OCCASIONS = ["Remembrance", "Prayer", "Baptism & New Life", "Benediction", "Children & Family", "Encouragement", "Fellowship"];
const MUSICIANS = ["Sheet music", "Backing tracks", "Piano-only tracks", "Vocal parts", "Instrumentals"];

export function loader() {
  const { songs } = db();
  const resources = songs.reduce((n, s) => n + s.resources.length, 0);
  const books = shelf().map(({ key, title, short, spine, spineInk, count, year }) => ({ key, title, short, spine, spineInk, count, year }));
  // A handful of well-linked songs to start with: playable, with a Bible reference, spread over the books.
  const picks = books.flatMap((b) =>
    songs.filter((s) => s.books[0]?.bookKey === b.key && s.playUrl && s.refs.length).slice(0, 2).map(toCard),
  ).slice(0, 8);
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
  // "For an occasion" and "For musicians", as on the live site; only those with songs are shown.
  const themeCount = new Map<string, number>(); const typeCount = new Map<string, number>();
  for (const s of songs) {
    for (const t of s.themes) themeCount.set(t, (themeCount.get(t) || 0) + 1);
    for (const y of new Set(s.resources.map((r) => TYPE_LABEL[r.type] || r.type))) typeCount.set(y, (typeCount.get(y) || 0) + 1);
  }
  const occasions = OCCASIONS.filter((t) => themeCount.get(t)).map((t) => ({ name: t, n: themeCount.get(t)! }));
  const musicians = MUSICIANS.filter((t) => typeCount.get(t)).map((t) => ({ name: t, n: typeCount.get(t)! }));
  return { count: songs.length, resources, books, picks, daily, occasions, musicians };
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

export default function Home() {
  const { count, resources, books, picks, daily, occasions, musicians } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const location = useLocation();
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
      <section className="hero">
        <p className="label">Christadelphian song resources</p>
        <h1>Find a song, play it, and find what goes with it</h1>
        <p className="lead">
          {count} hymns and worship songs from the Green Hymn Book and the Worship Books, with{" "}
          {resources.toLocaleString("en")} links to recordings, backing tracks, sheet music and lyrics.
        </p>
        <button
          type="button"
          className="bigsearch"
          onClick={() => navigate({ pathname: location.pathname, search: "?search=1" }, { preventScrollReset: true })}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          Search title, first line, number (Green 141) or passage
        </button>
      </section>

      {daily.length > 0 && <SongForTheDay songs={daily} />}

      <RecentlyViewed />

      <section>
        <h2 className="label">Find by book</h2>
        <ul className="shelf">
          {books.map((b) => (
            <li key={b.key}>
              <Link to={`/books/${b.key}`} className={`spine ink-${b.spineInk}`} style={{ background: b.spine, height: 230 + Math.min(40, b.count / 12) }}>
                <span className="spine-title">{b.title}</span>
                <span className="spine-count">{b.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {(occasions.length > 0 || musicians.length > 0) && (
        <section className="chipsets">
          {occasions.length > 0 && (
            <div>
              <h2 className="label">For an occasion</h2>
              <p className="tags">{occasions.map((o) => <Link key={o.name} className="tag" to={`/songs/?theme=${encodeURIComponent(o.name)}`}>{o.name} <span className="tag-n">{o.n}</span></Link>)}</p>
            </div>
          )}
          {musicians.length > 0 && (
            <div>
              <h2 className="label">For musicians</h2>
              <p className="tags">{musicians.map((o) => <Link key={o.name} className="tag" to={`/songs/?type=${encodeURIComponent(o.name)}`}>{o.name} <span className="tag-n">{o.n}</span></Link>)}</p>
            </div>
          )}
        </section>
      )}

      {picks.length > 0 && (
        <section>
          <h2 className="label">Songs to start with</h2>
          <ul className="songlist">{picks.map((s) => <SongRow key={s.id} s={s} />)}</ul>
          <p><Link to="/songs" className="btn">All {count} songs</Link> <Link to="/bible" className="btn ghost">Songs by Bible chapter</Link></p>
        </section>
      )}

      <HomeLists />
      <Readings />

      <section className="faq">
        <h2 className="label">Questions</h2>
        {qa.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
    </>
  );
}
