import { Link, data, useLoaderData } from "react-router";
import { db, toCard } from "../data/db.server";
import { breadcrumbLd, seo } from "../lib/seo";
import { trimText } from "../lib/format";
import { SongRow } from "../components/SongRow";
import { JsonLd } from "../components/JsonLd";

export function loader({ params }: { params: { ref?: string } }) {
  const { chapterBySlug, byChapter } = db();
  const chapter = chapterBySlug.get(params.ref ?? "");
  if (!chapter) throw data("Chapter not found", { status: 404 });
  const songs = [...byChapter.get(chapter)!].sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true })).map(toCard);
  return { chapter, slug: params.ref!, songs };
}

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  if (!loaderData) return [{ title: "Not found – Praise Library" }];
  const { chapter, slug, songs } = loaderData;
  return seo({
    title: `Songs based on ${chapter} – Christadelphian hymns and songs | Praise Library`,
    description: trimText(`${songs.length} Christadelphian hymn${songs.length > 1 ? "s and songs" : " or song"} based on ${chapter}: ${songs.slice(0, 6).map((s) => s.title).join(", ")}${songs.length > 6 ? " and more" : ""}.`, 300),
    path: `/bible/${slug}/`,
  });
}

export default function BibleChapter() {
  const { chapter, slug, songs } = useLoaderData<typeof loader>();
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Praise Library", path: "/" }, { name: "By Bible chapter", path: "/bible/" }, { name: chapter, path: `/bible/${slug}/` }])} />
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <Link to="/bible">By Bible chapter</Link> › <span aria-current="page">{chapter}</span></nav>
      <h1>Songs based on {chapter}</h1>
      <p className="muted">{songs.length} song{songs.length > 1 ? "s" : ""} in the library draw on {chapter}.</p>
      <ul className="songlist">{songs.map((s) => <SongRow key={s.id} s={s} />)}</ul>
    </>
  );
}
