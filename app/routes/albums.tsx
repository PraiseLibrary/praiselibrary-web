import { Link, useLoaderData } from "react-router";
import { db } from "../data/db.server";
import { seo } from "../lib/seo";
import { Art } from "../components/SongRow";

export function loader() {
  const { albums, albumTracks } = db();
  return { albums: albums.map((a) => ({ slug: a.slug, title: a.title, artist: a.artist, year: a.year, cover: a.cover, count: albumTracks.get(a.id)?.length ?? 0 })) };
}

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  return seo({
    title: "Christadelphian music albums | Praise Library",
    description: `${loaderData?.albums.length ?? ""} albums of Christadelphian hymns and worship songs, with the songs on each and where to listen.`,
    path: "/albums/",
  });
}

export default function Albums() {
  const { albums } = useLoaderData<typeof loader>();
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <span aria-current="page">Albums</span></nav>
      <h1>Albums</h1>
      <ul className="songlist">
        {albums.map((a) => (
          <li key={a.slug} className="songrow">
            <Art src={a.cover} color={null} size={56} />
            <Link to={`/albums/${a.slug}`} className="songrow-text">
              <span className="songrow-title">{a.title}</span>
              <span className="songrow-sub">{[a.artist, a.year, `${a.count} song${a.count > 1 ? "s" : ""}`].filter(Boolean).join(" · ")}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
