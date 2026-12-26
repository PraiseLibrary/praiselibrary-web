import { useEffect } from "react";
import { useLoaderData, useLocation, useNavigate } from "react-router";
import { bookEntries, db, isGreenHymn, listedBooks, toCard } from "../data/db.server";
import { cleanLine } from "../lib/format";
import { TOPICS, topicLink } from "../lib/topics";
import { homeText } from "../lib/homeText.server";
import { NOINDEX } from "../site";
import { HomePage, type HomeData } from "../components/HomePage";
import { seo } from "../lib/seo";
import { SITE_URL } from "../site";
import { CONTACT } from "../config";
import { JsonLd } from "../components/JsonLd";
import { Icon } from "../components/Icons";

export function loader() {
  const { songs } = db();
  const resources = songs.reduce((n, s) => n + s.resources.length, 0);
  // Each book on the shelf, with its five most popular songs for the preview. Green hymns show their first line,
  // because the number is already beside it; "(Orange)" after a title says nothing inside the Orange book.
  const books = listedBooks().map(({ key, title, short, spine, spineInk, count }) => {
    const popular = db().bookPopular.get(key);
    const top = popular?.length ? popular : bookEntries(key).slice(0, 5).map((e) => db().songById.get(e.card.id)!);
    return {
      key, title, spine, spineInk, count,
      top: top.slice(0, 5).map((s) => ({
        slug: s.slug,
        number: s.books.find((e) => e.bookKey === key)?.number ?? null,
        name: isGreenHymn(s) ? cleanLine(s.firstLine) : s.title.replace(new RegExp(`\\s*\\(${short}( \\d+)?\\)$`), ""),
      })),
    };
  });
  const songsPerTheme = new Map<string, number>();
  for (const s of songs) for (const th of s.themes) songsPerTheme.set(th, (songsPerTheme.get(th) || 0) + 1);
  const topics = TOPICS.map((x) => ({ slug: x.slug, name: x.name, to: topicLink(x, songsPerTheme) }));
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
    if (!used.has(s.id)) {
      used.add(s.id);
      // The big picture is the recording's own (e.g. the video still, as on the Bubble site); lists use album art.
      const still = s.resources.find((x) => x.embed === s.playUrl)?.image;
      daily.push({ ...toCard(s), image: still || s.image, refs: s.refs.slice(0, 2).join(", ") } as ReturnType<typeof toCard>);
    }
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
  // Smaller Spotify covers (300 px instead of 640) are plenty here.
  // Under each title: whoever performs at least two thirds of the album's songs here, else its year ("Various" says
  // little). Channel names such as "stephtappouras" count as the same person as "Steph Tappouras".
  const mainArtist = (id: number) => {
    const names = (db().albumTracks.get(id) || []).map((t) => t.artist || "");
    const plain = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
    const count = (x: string) => names.filter((n) => n && plain(n) === plain(x)).length;
    const top = names.filter((n) => /\s|[A-Z]/.test(n)).sort((a, b) => count(b) - count(a))[0];
    return top && count(top) * 3 >= names.length * 2 ? top : null;
  };
  const albums = db().popularAlbums.map((a) => ({ slug: a.slug, title: a.title, artist: mainArtist(a.id) || (a.year ? String(a.year) : null), cover: a.cover && a.cover.replace("ab67616d0000b273", "ab67616d00001e02") }));
  return { count: songs.length, resources, books, topics, daily, newest, albums, text: homeText(counts) };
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

const EDIT_TEXT = "https://github.com/PraiseLibrary/praiselibrary-web/edit/main/content/home.txt";

export default function Home() {
  const data = useLoaderData<typeof loader>();
  const { count, resources } = data;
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
          { "@context": "https://schema.org", "@type": "Organization", name: "Praise Library", url: SITE_URL + "/", logo: `${SITE_URL}/brand/icon-512.png`, email: CONTACT },
          { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
        ]}
      />
      {NOINDEX && <p className="homeedit wrap"><a href={EDIT_TEXT} target="_blank" rel="noopener">Edit Home text</a></p>}
      <HomePage
        d={data as HomeData}
        faq={
          <section className="faq quiet">
            {data.text["Questions title"] && <h2>{data.text["Questions title"]}</h2>}
            {qa.map(([q, a]) => <details key={q}><summary>{q}<Icon name="down" size={20} width={2} /></summary><p>{a}</p></details>)}
          </section>
        }
      />
    </>
  );
}
