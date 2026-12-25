import { useEffect } from "react";
import { Link, data, useLoaderData } from "react-router";
import { db, fullName, isGreenHymn, neighbours, relatedByChapter, type Resource } from "../data/db.server";
import { breadcrumbLd, seo } from "../lib/seo";
import { chapterOf, cleanLine, refSlug, TYPE_LABEL, trimText } from "../lib/format";
import { playItem, trackClick } from "../lib/play";
import { warm } from "../lib/warmup";
import { SITE_URL } from "../site";
import { Art, PlayIcon, SongRow } from "../components/SongRow";
import { SourceIcon } from "../components/SourceIcon";
import { JsonLd } from "../components/JsonLd";
import { BiblePanel } from "../components/BiblePanel";
import { ShareButton, rememberSong } from "../components/Live";
import { AddToPlaylist } from "../components/AddToPlaylist";
import { Lyrics } from "../components/Lyrics";
import type { PItem } from "../lib/playlists";
import { PLAYLIST_TYPES } from "../lib/playlistPick";

export function loader({ params }: { params: { slug?: string } }) {
  const s = db().songBySlug.get(params.slug ?? "");
  if (!s) throw data("Song not found", { status: 404 });
  const name = fullName(s);
  const types = [...new Set(s.resources.map((r) => TYPE_LABEL[r.type] || r.type))];
  const description = trimText(
    `${name}${s.books.length ? ` (${s.books.map((e) => `${e.bookTitle} #${e.number ?? "–"}`).join(", ")})` : ""}.` +
      (s.firstLine && !isGreenHymn(s) ? ` First line: “${cleanLine(s.firstLine)}”.` : "") +
      (s.refs.length ? ` Bible: ${s.refs.join(", ")}.` : "") +
      (types.length ? ` Free links to ${types.join(", ").toLowerCase()}.` : ""),
    300,
  );
  const crumbs = [{ name: "Praise Library", path: "/" }];
  if (s.books[0]) crumbs.push({ name: s.books[0].bookTitle, path: `/books/${s.books[0].bookKey}/` });
  crumbs.push({ name: s.title, path: `/song/${s.slug}/` });
  return { song: s, name, description, crumbs, related: relatedByChapter(s), around: neighbours(s) };
}

export function meta({ loaderData }: { loaderData?: ReturnType<typeof loader> }) {
  if (!loaderData) return [{ title: "Song not found – Praise Library" }];
  const { song: s, name, description } = loaderData;
  const book = s.books[0];
  const bookBit = book ? ` – ${book.bookTitle}${book.number != null ? ` #${book.number}` : ""}` : "";
  return seo({ title: `${name}${bookBit} | Praise Library`, description, path: `/song/${s.slug}/`, image: s.image });
}

// Default play: the song's main recording, as on the Bubble site.
function defaultResource(resources: Resource[], playUrl: string | null) {
  return resources.find((r) => r.embed && r.embed === playUrl) || resources.find((r) => r.embed && r.section === "Listen") || null;
}

export default function SongPage() {
  const { song: s, name, crumbs, related, around } = useLoaderData<typeof loader>();
  const main = defaultResource(s.resources, s.playUrl);
  const composers = s.composers.join(", ");
  const play = (r: Resource) => playItem({ songId: s.id, slug: s.slug, title: s.title, composers, label: s.label, url: r.embed!, resourceId: r.id });
  const sections = [...new Set(s.resources.map((r) => r.section))];
  // The whole song can go on a playlist only if there is a recording a playlist would play.
  const canList = s.resources.some((r) => r.section === "Listen" && r.embed && PLAYLIST_TYPES.includes(r.type));
  const base: PItem = { s: s.id, g: s.slug, ti: s.title, l: s.label, i: s.image, c: composers };
  const songItem: PItem = { ...base, pu: s.playUrl };
  useEffect(() => {
    rememberSong({ id: s.id, slug: s.slug, title: s.title, firstLine: s.firstLine, label: s.label, color: s.color, image: s.image, playUrl: s.playUrl, composers });
  }, [s.id]);
  // Play is the usual next tap on a song page.
  useEffect(() => warm(main?.embed), [s.id]);
  const recordings = s.resources.filter((r) => ["Official Recording", "Video"].includes(r.type)).slice(0, 10);

  return (
    <article className="song" data-song-id={s.id}>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "MusicComposition",
            name,
            url: `${SITE_URL}/song/${s.slug}/`,
            ...(name !== s.title || s.altTitle ? { alternateName: [name !== s.title ? s.title : null, s.altTitle].filter(Boolean) } : {}),
            ...(s.composers.length ? { composer: s.composers.map((n) => ({ "@type": "Person", name: n })) } : {}),
            ...(s.lyricists.length ? { lyricist: s.lyricists.map((n) => ({ "@type": "Person", name: n })) } : {}),
            ...(s.year ? { dateCreated: String(s.year) } : {}),
            ...(s.description ? { description: s.description } : {}),
            ...(s.firstLine ? { abstract: s.firstLine } : {}),
            ...(s.refs.length ? { about: s.refs.map((r) => ({ "@type": "CreativeWork", name: `Bible: ${r}` })) } : {}),
            ...(s.themes.length ? { genre: s.themes } : {}),
            ...(s.books.length ? { includedInDataCatalog: s.books.map((e) => ({ "@type": "Book", name: e.bookTitle, url: `${SITE_URL}/books/${e.bookKey}/` })) } : {}),
            ...(recordings.length ? { recordedAs: recordings.map((r) => ({ "@type": "MusicRecording", name: r.title, url: r.link, ...(r.artist ? { byArtist: { "@type": "MusicGroup", name: r.artist } } : {}) })) } : {}),
          },
          breadcrumbLd(crumbs),
        ]}
      />
      <nav className="crumbs" aria-label="Breadcrumb">
        {crumbs.slice(0, -1).map((c) => (
          <span key={c.path}><Link to={c.path.replace(/\/$/, "") || "/"}>{c.name}</Link> › </span>
        ))}
        <span aria-current="page">{s.title}</span>
      </nav>

      <header className="song-head">
        <Art src={s.image} color={s.color} size={112} label={s.label} />
        <div className="song-head-text">
          {s.books.length > 0 && (
            <p className="chips">
              {s.books.map((e) => (
                <Link key={e.bookKey} to={`/books/${e.bookKey}`} className="chip" style={e === s.books[0] && s.color ? { background: s.color } : undefined}>
                  {e.bookShort} #{e.number ?? "–"}
                </Link>
              ))}
            </p>
          )}
          <h1>{s.title}</h1>
          {s.firstLine && cleanLine(s.firstLine).toLowerCase() !== s.title.toLowerCase() && <p className="quote">“{cleanLine(s.firstLine)}”</p>}
          {composers && <p className="muted"><Composers s={s} /></p>}
          <p className="actions">
            {main && (
              <button type="button" className="btn primary" data-warm={main.embed} onClick={() => play(main)}>
                <PlayIcon /> Play {main.type === "Video" ? "video" : "recording"}
              </button>
            )}
            {canList && <AddToPlaylist item={songItem} what={`“${s.title}”`} />}
            <ShareButton title={s.title} text={`${s.title}${s.label ? ` (${s.label})` : ""} on Praise Library`} />
          </p>
        </div>
      </header>

      {s.description && <p>{s.description}</p>}

      <section className="card details">
        <h2 className="label">Details</h2>
        <dl>
          {s.books.length > 0 && (
            <>
              <dt>Song book</dt>
              <dd>
                {s.books.map((e) => (
                  <span key={e.bookKey} className="block">
                    <Link to={`/books/${e.bookKey}`}>{e.bookTitle}</Link> #{e.number ?? "–"}
                    {e.page ? <span className="muted"> (page {e.page})</span> : null}
                  </span>
                ))}
              </dd>
            </>
          )}
          {s.composers.length > 0 && (<><dt>Composer</dt><dd><Composers s={s} /></dd></>)}
          {s.albums.length > 0 && (
            <>
              <dt>Albums</dt>
              <dd>
                {s.albums.map((a, i) => (
                  <span key={a.id}>{i > 0 && ", "}<Link to={`/albums/${a.slug}`}>{a.title}</Link>{a.year ? <span className="muted"> ({a.year})</span> : null}</span>
                ))}
              </dd>
            </>
          )}
          {s.lyricists.length > 0 && (<><dt>Words</dt><dd>{s.lyricists.join(", ")}</dd></>)}
          {s.year && (<><dt>Written</dt><dd>{s.year}</dd></>)}
          {s.key && (<><dt>Key</dt><dd>{s.key}</dd></>)}
          {s.refs.length > 0 && (
            <>
              <dt>Bible</dt>
              <dd>
                {s.refs.map((r, i) => (
                  <span key={r}>
                    {i > 0 && ", "}
                    <Link to={`/bible/${refSlug(chapterOf(r))}`}>{r}</Link>
                  </span>
                ))}
              </dd>
            </>
          )}
          {s.themes.length > 0 && (<><dt>Themes</dt><dd>{s.themes.join(", ")}</dd></>)}
        </dl>
      </section>

      <BiblePanel refs={s.refs} />

      {sections.length > 0 ? (
        sections.map((sec) => (
          <section key={sec} className="res">
            <h2 className="label">{sec === "Listen" ? "Listen & resources" : sec}</h2>
            <ul>
              {s.resources.filter((r) => r.section === sec).map((r) => (
                <li key={r.id} className="resrow">
                  <span className="resart"><Art src={r.image} color={s.color} size={44} /><SourceIcon k={r.icon} size={24} /></span>
                  <span className="restext">
                    <span className="restitle">{r.title}</span>
                    <span className="muted small">
                      {[r.source, r.type, r.artist, r.album ? `album “${r.album}”` : null].filter(Boolean).join(" · ")}
                      {r.blocked && " · plays on its own site"}
                    </span>
                  </span>
                  {r.embed && (
                    <button type="button" className="iconbtn" aria-label={`Play ${r.source} ${r.type}`} data-warm={r.embed} onClick={() => play(r)}>
                      <PlayIcon />
                    </button>
                  )}
                  {r.embed && r.section === "Listen" && <AddToPlaylist compact item={{ ...base, r: r.id, d: `${r.source} · ${r.type}`, t: r.type, u: r.embed, i: r.image || s.image }} what={`this ${r.source} ${r.type.toLowerCase()}`} />}
                  <a href={r.link} target="_blank" rel="noopener" className="iconbtn ghost" aria-label={`Open on ${r.source}`} onClick={() => trackClick(s.id, r.id)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <p className="muted">No recordings linked yet. Know one? Email the link to <a href="mailto:contact@praiselibrary.com">contact@praiselibrary.com</a>.</p>
      )}

      {s.lyrics && <Lyrics steps={s.lyrics} copyright={s.copyright} />}




      {around && (around.prev || around.next) && (
        <nav className="around" aria-label={`Next and previous in the ${around.book} book`}>
          {around.prev ? <Link to={`/song/${around.prev.card.slug}`}>← {around.book} {around.prev.number}</Link> : <span />}
          {around.next ? <Link to={`/song/${around.next.card.slug}`}>{around.book} {around.next.number} →</Link> : <span />}
        </nav>
      )}

      {related.map((g) => (
        <section key={g.chapter}>
          <h2 className="label">
            Also on <Link to={`/bible/${g.slug}`}>{g.chapter}</Link>
          </h2>
          <ul className="songlist">{g.songs.map((c) => <SongRow key={c.id} s={c} />)}</ul>
        </section>
      ))}

      {s.copyright && !s.lyrics && <p className="muted small">{s.copyright}</p>}
    </article>
  );
}

/** Composer names, linked to their pages where the library knows them. */
function Composers({ s }: { s: { composers: string[]; composerLinks: { id: number; name: string; slug: string }[] } }) {
  const linked = new Map(s.composerLinks.map((p) => [p.name.toLowerCase(), p]));
  const names = s.composers.length ? s.composers : s.composerLinks.map((p) => p.name);
  return (
    <>
      {names.map((n, i) => {
        const p = linked.get(n.toLowerCase()) || (s.composerLinks.length === names.length ? s.composerLinks[i] : undefined);
        return <span key={n}>{i > 0 && ", "}{p ? <Link to={`/composers/${p.slug}`}>{n}</Link> : n}</span>;
      })}
    </>
  );
}
