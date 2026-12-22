import { Link, data, useLoaderData } from "react-router";
import { db, toCard } from "../data/db.server";
import { breadcrumbLd, seo } from "../lib/seo";
import { trimText } from "../lib/format";
import { SITE_URL } from "../site";
import { SongRow } from "../components/SongRow";
import { SourceIcon } from "../components/SourceIcon";
import { hostOf, keyOfHost } from "../lib/sources";
import { JsonLd } from "../components/JsonLd";

export function loader({ params }: { params: { slug?: string } }) {
  const { albums, albumTracks } = db();
  const id = Number(String(params.slug).split("-")[0]);
  const album = albums.find((a) => a.id === id);
  if (!album) throw data("Not found", { status: 404 });
  const tracks = (albumTracks.get(id) || []).map((t) => ({ track: t.track, card: toCard(t.song) }));
  return { album, tracks };
}

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  if (!loaderData) return [{ title: "Not found | Praise Library" }];
  const { album: a, tracks } = loaderData;
  return seo({
    title: `${a.title}${a.artist && a.artist !== "Various" ? ` – ${a.artist}` : ""} (album) | Praise Library`,
    description: trimText(`${a.title}${a.year ? ` (${a.year})` : ""}${a.artist ? ` by ${a.artist}` : ""}: ${tracks.length} song${tracks.length > 1 ? "s" : ""} with recordings, Bible references and resources.${a.description ? ` ${a.description}` : ""}`, 300),
    path: `/albums/${a.slug}/`,
    image: a.cover,
  });
}

export default function AlbumPage() {
  const { album: a, tracks } = useLoaderData<typeof loader>();
  return (
    <>
      <JsonLd data={[
        { "@context": "https://schema.org", "@type": "MusicAlbum", name: a.title, url: `${SITE_URL}/albums/${a.slug}/`, numTracks: tracks.length,
          ...(a.artist && a.artist !== "Various" ? { byArtist: { "@type": "MusicGroup", name: a.artist } } : {}), ...(a.year ? { datePublished: String(a.year) } : {}), ...(a.cover ? { image: a.cover } : {}) },
        breadcrumbLd([{ name: "Praise Library", path: "/" }, { name: "Albums", path: "/albums/" }, { name: a.title, path: `/albums/${a.slug}/` }]),
      ]} />
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <Link to="/albums">Albums</Link> › <span aria-current="page">{a.title}</span></nav>
      <header className="book-head">
        {a.cover ? <img src={a.cover} alt={`${a.title} cover`} className="cover square" width={128} height={128} /> : null}
        <div>
          <p className="label">{a.type || "Album"}</p>
          <h1>{a.title}</h1>
          <p className="muted">
            {[a.artist, a.year, `${tracks.length} song${tracks.length > 1 ? "s" : ""} in the library`, a.label].filter(Boolean).join(" · ")}
          </p>
          {a.description && <p>{a.description}</p>}
          <p className="actions">
            {a.spotify && <a className="btn ghost" href={a.spotify} target="_blank" rel="noopener"><SourceIcon k={keyOfHost(hostOf(a.spotify))} /> Open on Spotify</a>}
            {a.website && <a className="btn ghost" href={a.website} target="_blank" rel="noopener"><SourceIcon k={keyOfHost(hostOf(a.website))} /> Album website</a>}
          </p>
        </div>
      </header>
      <ul className="songlist">{tracks.map((t) => <SongRow key={t.card.id} s={t.card} number={t.track} />)}</ul>
    </>
  );
}
