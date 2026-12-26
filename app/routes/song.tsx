import { useEffect } from "react";
import { Link, data, useLoaderData } from "react-router";
import { db, fullName, isGreenHymn, neighbours, relatedByChapter, type Resource } from "../data/db.server";
import { breadcrumbLd, seo } from "../lib/seo";
import { chapterOf, cleanLine, refSlug, TYPE_LABEL, trimText } from "../lib/format";
import { playItem } from "../lib/play";
import { warm } from "../lib/warmup";
import { SITE_URL } from "../site";
import { Art, PlayIcon } from "../components/SongRow";
import { SingPanel } from "../components/SingPanel";
import { CoverRow } from "../components/CoverRow";
import { Icon } from "../components/Icons";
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
    <article className="song full" data-song-id={s.id}>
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
      <header className="song-head wrap">
        <div className="song-head-text">
          {s.books.length > 0 && (
            <p className="song-books">
              {s.books.map((e) => <Link key={e.bookKey} to={`/books/${e.bookKey}`}>{e.bookShort}{e.number != null ? ` ${e.number}` : ""}</Link>)}
            </p>
          )}
          <h1>{s.title}</h1>
          {s.firstLine && cleanLine(s.firstLine).toLowerCase() !== s.title.toLowerCase() && <p className="quote">“{cleanLine(s.firstLine)}”</p>}
          <p className="actions">
            {main && (
              <button type="button" className="btn primary big" data-warm={main.embed} onClick={() => play(main)}>
                <PlayIcon size={22} /> Play {main.type === "Video" ? "video" : "recording"}
              </button>
            )}
            {canList && <AddToPlaylist item={songItem} what={`“${s.title}”`} />}
            <ShareButton title={s.title} text={`${s.title}${s.label ? ` (${s.label})` : ""} on Praise Library`} />
          </p>
        </div>
        <Art src={s.image} color={s.color} size={300} label={s.label} />
      </header>

      <section className="wrap" aria-label="Details">
        <dl className="facts">
          {s.books.length > 0 && (
            <Fact name={s.books.length > 1 ? "Song books" : "Song book"}>
              {s.books.map((e) => (
                <span key={e.bookKey} className="block">
                  <Link to={`/books/${e.bookKey}`}>{e.bookTitle}</Link>
                  {(e.number != null || e.page) && <span className="muted block">{[e.number != null ? `Number ${e.number}` : null, e.page ? `${e.number != null ? "page" : "Page"} ${e.page}` : null].filter(Boolean).join(", ")}</span>}
                </span>
              ))}
            </Fact>
          )}
          {(s.composers.length > 0 || s.composerLinks.length > 0) && <Fact name="Composer"><Composers s={s} /></Fact>}
          {s.lyricists.length > 0 && <Fact name="Words">{s.lyricists.join(", ")}</Fact>}
          {s.albums.length > 0 && (
            <Fact name={s.albums.length > 1 ? "Albums" : "Album"}>
              {s.albums.map((a) => <span key={a.id} className="block"><Link to={`/albums/${a.slug}`}>{a.title}</Link>{a.year ? <span className="muted"> {a.year}</span> : null}</span>)}
            </Fact>
          )}
          {s.year && <Fact name="Written">{s.year}</Fact>}
          {s.key && <Fact name="Key">{s.key}</Fact>}
          {s.refs.length > 0 && (
            <Fact name="Bible">
              {s.refs.map((r, i) => <span key={r}>{i > 0 && ", "}<Link to={`/bible/${refSlug(chapterOf(r))}`}>{r}</Link></span>)}
            </Fact>
          )}
          {s.themes.length > 0 && (
            <Fact name={s.themes.length > 1 ? "Themes" : "Theme"}>
              {s.themes.map((t, i) => <span key={t}>{i > 0 && ", "}<Link to={`/songs/?theme=${encodeURIComponent(t)}`}>{t}</Link></span>)}
            </Fact>
          )}
        </dl>
        {s.description && <p className="song-about">{s.description}</p>}
      </section>

      {/* The icons come first on phones; on wide screens the passage sits to their left. */}
      <div className={`song-body wrap${s.refs.length ? "" : " alone"}`}>
        <section className="sing" aria-labelledby="sing-h">
          {s.resources.length > 0 ? (
            <>
              <h2 id="sing-h">How would you like to sing it?</h2>
              <SingPanel key={s.id} resources={s.resources} songId={s.id} title={s.title} color={s.color} image={s.image} base={base} onPlay={play} />
            </>
          ) : (
            <>
              <h2 id="sing-h">No recordings yet</h2>
              <p className="muted">Know one? Email the link to <a href="mailto:contact@praiselibrary.com">contact@praiselibrary.com</a>.</p>
            </>
          )}
        </section>
        <BiblePanel key={s.id} refs={s.refs} />
      </div>

      {s.lyrics && <div className="wrap"><Lyrics steps={s.lyrics} copyright={s.copyright} /></div>}
      {(related.length > 0 || around) && <hr className="rule" />}

      {related.map((g) => (
        <CoverRow
          key={g.chapter}
          small
          title={<>More songs from <Link to={`/bible/${g.slug}`}>{g.chapter}</Link></>}
          items={g.songs.map((c) => ({ key: c.id, to: `/song/${c.slug}`, title: c.title, sub: (c.label || "").replace("#", "") || c.composers, image: c.image, color: c.color, label: c.label }))}
        />
      ))}

      {around && (around.prev || around.next) && (
        <nav className="around wrap" aria-label={`Next and previous in the ${around.book} book`}>
          {around.prev ? <Link to={`/song/${around.prev.card.slug}`}><Icon name="prev" size={20} width={2} />{around.book} {around.prev.number}</Link> : <span />}
          {around.next ? <Link to={`/song/${around.next.card.slug}`}>{around.book} {around.next.number}<Icon name="next" size={20} width={2} /></Link> : <span />}
        </nav>
      )}

      {s.copyright && !s.lyrics && <p className="muted small wrap">{s.copyright}</p>}
    </article>
  );
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return <div><dt>{name}</dt><dd>{children}</dd></div>;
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
