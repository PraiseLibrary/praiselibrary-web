import { useState } from "react";
import { Link, data, useLoaderData, useNavigate } from "react-router";
import { bookEntries, db, shelf } from "../data/db.server";
import { breadcrumbLd, seo } from "../lib/seo";
import { trimText } from "../lib/format";
import { SITE_URL } from "../site";
import { SongRow } from "../components/SongRow";
import { SourceIcon } from "../components/SourceIcon";
import { useInAustralia } from "../lib/region";
import { JsonLd } from "../components/JsonLd";

export function loader({ params }: { params: { key?: string } }) {
  const book = shelf().find((b) => b.key === params.key);
  if (!book) throw data("Book not found", { status: 404 });
  return { book, entries: bookEntries(book.key), links: db().bookLinks.get(book.id) || [] };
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
  const { book: b, entries, links } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const australia = useInAustralia();
  const [num, setNum] = useState("");
  const [missing, setMissing] = useState(false);
  const [choices, setChoices] = useState<typeof entries>([]);
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    // "07", " 7 " and "#7" all mean 7. Two songs can share a number: then list both.
    const n = parseInt(num.replace(/\D/g, ""), 10);
    const hits = Number.isFinite(n) ? entries.filter((x) => x.number === n) : [];
    if (hits.length === 1) navigate(`/song/${hits[0].card.slug}`);
    else { setChoices(hits); setMissing(hits.length === 0); }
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
          {b.buy && (
            <div className="buybook">
              {b.buy.note && <p>{b.buy.note}</p>}
              <a className="btn" href={(australia && b.buy.urlAu) || b.buy.url} target="_blank" rel="noopener">{b.buy.label}</a>
            </div>
          )}
          <form className="goto" onSubmit={go} noValidate>
            <label htmlFor="goto">Go to number</label>
            <input id="goto" className="input" inputMode="numeric" value={num} onChange={(e) => { setNum(e.target.value); setMissing(false); setChoices([]); }} placeholder="e.g. 141" />
            <button className="btn" type="submit">Go</button>
          </form>
          {missing && <p className="muted small" role="status">No song with that number in this book.</p>}
          {choices.length > 1 && (
            <p className="small" role="status">
              {choices.length} songs share that number:{" "}
              {choices.map((c, i) => <span key={c.card.id}>{i ? " · " : ""}<Link to={`/song/${c.card.slug}`}>{c.card.title}</Link></span>)}
            </p>
          )}
        </div>
      </header>
      {links.length > 0 && (
        <section className="card wholebook">
          <h2 className="label">Listen to the whole book</h2>
          <ul className="plain">
            {links.map((l) => {
              const embed = l.url.match(/open\.spotify\.com\/(?:embed\/)?((?:album|playlist)\/[A-Za-z0-9]+)/);
              return (
                <li key={l.url} className="resrow">
                  <SourceIcon k={l.icon} size={24} />
                  <span className="restext"><span className="restitle">{l.title}</span><span className="muted small">{l.source} · {l.type}</span></span>
                  {embed && (
                    <button type="button" className="btn primary sq" aria-label={`Play ${l.title}`} data-warm="https://open.spotify.com/"
                      onClick={() => window.CMPlayer?.load({ url: `https://open.spotify.com/embed/${embed[1]}`, title: b.title, sub: `${l.source} ${l.type.toLowerCase()}`, href: `/books/${b.key}/` })}>
                      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7z" fill="currentColor" /></svg>
                    </button>
                  )}
                  <a className="btn sq" href={l.url} target="_blank" rel="noopener" aria-label={`Open ${l.title} on ${l.source}`}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <ul className="songlist">
        {entries.map((e) => <SongRow key={`${e.card.id}-${e.number}`} s={e.card} number={e.number} />)}
      </ul>
    </>
  );
}
