import { Link, useLoaderData } from "react-router";
import { db } from "../data/db.server";
import { seo } from "../lib/seo";
import { refSlug } from "../lib/format";
import { Readings } from "../components/Live";

export function loader() {
  const { chapters, byChapter } = db();
  // Group chapters under their Bible book, in canon order as stored ("Psalm 23" -> "Psalm").
  const groups = new Map<string, { chapter: string; slug: string; count: number }[]>();
  for (const c of chapters) {
    const book = c.replace(/\s+\d+$/, "");
    if (!groups.has(book)) groups.set(book, []);
    groups.get(book)!.push({ chapter: c, slug: refSlug(c), count: byChapter.get(c)!.length });
  }
  return { groups: [...groups].map(([book, items]) => ({ book, items })), total: chapters.length, chapters };
}

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  return seo({
    title: "Christadelphian songs by Bible chapter | Praise Library",
    description: `Find Christadelphian hymns and songs by the Bible chapter they are based on: ${loaderData?.total ?? 0} chapters covered.`,
    path: "/bible/",
  });
}

export default function Bible() {
  const { groups, chapters } = useLoaderData<typeof loader>();
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <span aria-current="page">By Bible chapter</span></nav>
      <h1>Songs by Bible chapter</h1>
      <Readings chapters={chapters} />
      <p className="muted">Choose a chapter to see the songs that draw on it.</p>
      <div className="biblegrid">
        {groups.map((g) => (
          <section key={g.book} className="biblebook">
            <h2>{g.book}</h2>
            <p className="chapters">
              {g.items.map((c) => (
                <Link key={c.slug} to={`/bible/${c.slug}`} className="chap" title={`${c.chapter}: ${c.count} song${c.count > 1 ? "s" : ""}`}>
                  {c.chapter.slice(g.book.length).trim() || c.chapter}
                  <span className="chap-n">{c.count}</span>
                </Link>
              ))}
            </p>
          </section>
        ))}
      </div>
    </>
  );
}
