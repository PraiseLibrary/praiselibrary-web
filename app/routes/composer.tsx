import { Link, data, useLoaderData } from "react-router";
import { db, toCard } from "../data/db.server";
import { breadcrumbLd, seo } from "../lib/seo";
import { trimText } from "../lib/format";
import { SITE_URL } from "../site";
import { SongRow } from "../components/SongRow";
import { JsonLd } from "../components/JsonLd";

export function loader({ params }: { params: { slug?: string } }) {
  const { persons, personSongs } = db();
  const id = Number(String(params.slug).split("-")[0]);
  const person = persons.find((p) => p.id === id);
  if (!person) throw data("Not found", { status: 404 });
  const songs = [...(personSongs.get(id) || [])].sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true })).map(toCard);
  return { person, songs, moved: person.slug !== params.slug };
}

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  if (!loaderData) return [{ title: "Not found | Praise Library" }];
  const { person: p, songs } = loaderData;
  return seo({
    title: `${p.name} – songs and resources | Praise Library`,
    description: trimText(`${songs.length} Christadelphian song${songs.length > 1 ? "s" : ""} by ${p.name}: ${songs.slice(0, 6).map((s) => s.title).join(", ")}${songs.length > 6 ? " and more" : ""}. Recordings, sheet music and lyrics links.`, 300),
    path: `/composers/${p.slug}/`,
  });
}

export default function ComposerPage() {
  const { person: p, songs } = useLoaderData<typeof loader>();
  return (
    <>
      <JsonLd data={[
        { "@context": "https://schema.org", "@type": p.kind === "organisation" ? "Organization" : "Person", name: p.name, url: `${SITE_URL}/composers/${p.slug}/`, ...(p.website ? { sameAs: [p.website] } : {}) },
        breadcrumbLd([{ name: "Praise Library", path: "/" }, { name: "Composers", path: "/composers/" }, { name: p.name, path: `/composers/${p.slug}/` }]),
      ]} />
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <Link to="/composers">Composers</Link> › <span aria-current="page">{p.name}</span></nav>
      <h1>{p.name}</h1>
      <p className="muted">
        {songs.length} song{songs.length > 1 ? "s" : ""} in the library{p.location ? ` · ${p.location}` : ""}
        {p.website && (<> · <a href={p.website.startsWith("http") ? p.website : `https://${p.website}`} rel="noopener">{p.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a></>)}
      </p>
      {p.bio && <p>{p.bio}</p>}
      <ul className="songlist">{songs.map((s) => <SongRow key={s.id} s={s} />)}</ul>
    </>
  );
}
