import { Link, useLoaderData } from "react-router";
import { db } from "../data/db.server";
import { seo } from "../lib/seo";

export function loader() {
  const { persons, personSongs } = db();
  return { people: persons.map((p) => ({ slug: p.slug, name: p.name, count: personSongs.get(p.id)?.length ?? 0 })) };
}

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  return seo({
    title: "Christadelphian song composers | Praise Library",
    description: `The ${loaderData?.people.length ?? ""} composers and writers of the songs in Praise Library, with their songs and resources.`,
    path: "/composers/",
  });
}

export default function Composers() {
  const { people } = useLoaderData<typeof loader>();
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <span aria-current="page">Composers</span></nav>
      <h1>Composers</h1>
      <p className="muted">Composers credited in the library. Many Green Hymn Book credits are still being added.</p>
      <ul className="plainlist cols">
        {people.map((p) => (
          <li key={p.slug}><Link to={`/composers/${p.slug}`}>{p.name}</Link> <span className="muted small">{p.count}</span></li>
        ))}
      </ul>
    </>
  );
}
