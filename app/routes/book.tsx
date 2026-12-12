import { useState } from "react";
import { Link, data, useLoaderData, useNavigate } from "react-router";
import { bookEntries, shelf } from "../data/db.server";
import { breadcrumbLd, seo } from "../lib/seo";
import { trimText } from "../lib/format";
import { SITE_URL } from "../site";
import { SongRow } from "../components/SongRow";
import { JsonLd } from "../components/JsonLd";

export function loader({ params }: { params: { key?: string } }) {
  const book = shelf().find((b) => b.key === params.key);
  if (!book) throw data("Book not found", { status: 404 });
  return { book, entries: bookEntries(book.key) };
}

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  if (!loaderData) return [{ title: "Book not found – Praise Library" }];
  const { book: b, entries } = loaderData;
  return seo({
    title: `${b.title} – song list and resources | Praise Library`,
    description: trimText(`All ${entries.length} songs in the ${b.title}${b.year ? ` (${b.year})` : ""}, with song numbers, first lines, Bible references and free links to recordings, backing tracks, sheet music and lyrics.`, 300),
    path: `/books/${b.key}/`,
    image: b.image,
  });
}

export default function BookPage() {
  const { book: b, entries } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const [num, setNum] = useState("");
  const [missing, setMissing] = useState(false);
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const hit = entries.find((x) => String(x.number) === num.trim());
    if (hit) navigate(`/song/${hit.card.slug}`);
    else setMissing(true);
  };
  const crumbs = [{ name: "Praise Library", path: "/" }, { name: b.title, path: `/books/${b.key}/` }];
  return (
    <>
      <JsonLd
        data={[
          { "@context": "https://schema.org", "@type": "Book", name: b.title, url: `${SITE_URL}/books/${b.key}/`, ...(b.publisher ? { publisher: { "@type": "Organization", name: b.publisher } } : {}), ...(b.year ? { datePublished: String(b.year) } : {}) },
          breadcrumbLd(crumbs),
        ]}
      />
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <span aria-current="page">{b.title}</span></nav>
      <header className="book-head">
        {b.image ? <img src={b.image} alt={`${b.title} cover`} className="cover" width={96} height={128} /> : <span className={`cover spine ink-${b.spineInk}`} style={{ background: b.spine }} aria-hidden="true" />}
        <div>
          <h1>{b.title}</h1>
          <p className="muted">
            {entries.length} songs{b.publisher ? ` · ${b.publisher}` : ""}{b.year ? ` · ${b.year}` : ""}
            {b.website && (<> · <a href={b.website.startsWith("http") ? b.website : `https://${b.website}`} rel="noopener">{b.website.replace(/^https?:\/\//, "")}</a></>)}
          </p>
          {b.description && <p>{b.description}</p>}
          <form className="goto" onSubmit={go}>
            <label htmlFor="goto">Go to number</label>
            <input id="goto" className="input" inputMode="numeric" pattern="[0-9]*" value={num} onChange={(e) => { setNum(e.target.value); setMissing(false); }} placeholder="e.g. 141" />
            <button className="btn" type="submit">Go</button>
          </form>
          {missing && <p className="muted small" role="status">No song with that number in this book.</p>}
        </div>
      </header>
      <ul className="songlist">
        {entries.map((e) => <SongRow key={`${e.card.id}-${e.number}`} s={e.card} number={e.number} />)}
      </ul>
    </>
  );
}
