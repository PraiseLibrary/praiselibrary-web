import { Link, data, useLoaderData } from "react-router";
import { songBySlug, songs, type Resource, type Song } from "../data/songs";

export function loader({ params }: { params: { slug?: string } }) {
  const song = songBySlug(params.slug);
  if (!song) throw data("Song not found", { status: 404 });
  const i = songs.indexOf(song);
  const next = songs[(i + 1) % songs.length];
  return { song, next: { slug: next.slug, title: next.title } };
}

export function meta({ loaderData }: { loaderData?: { song: Song } }) {
  if (!loaderData) return [{ title: "Song not found – Praise Library" }];
  const s = loaderData.song;
  return [
    { title: `${s.title} – ${s.book_label ?? "Praise Library"}` },
    { name: "description", content: `${s.title}${s.first_line ? ` (“${s.first_line}”)` : ""}. Recordings and resources.` },
  ];
}

function play(song: Song, r: Resource) {
  if (!r.embed || typeof window === "undefined") return;
  const sub = [song.composers, song.book_label].filter(Boolean).join(" · ");
  window.CMPlayer?.load({
    url: r.embed,
    title: song.title,
    sub,
    href: `/songs/${song.slug}`,
  });
}

export default function SongPage() {
  const { song, next } = useLoaderData<typeof loader>();
  const sections = Array.from(new Set(song.resources.map((r) => r.section)));
  return (
    <article>
      <p className="label">
        <Link to="/">← All test songs</Link>
      </p>
      {song.book_label && (
        <span className="chip" style={{ background: song.book_color ?? undefined }}>
          {song.book_label}
        </span>
      )}
      <h1>{song.title}</h1>
      {song.first_line && <p className="quote">“{song.first_line}”</p>}
      <p className="muted">
        {[song.composers, song.themes, song.bible_references].filter(Boolean).join(" · ")}
      </p>

      {sections.map((sec) => (
        <section key={sec} className="res">
          <h2 className="label">{sec}</h2>
          <ul>
            {song.resources
              .filter((r) => r.section === sec)
              .map((r) => (
                <li key={r.id} className="row">
                  {r.embed ? (
                    <button
                      type="button"
                      className="btn play"
                      aria-label={`Play ${r.source} ${r.type}`}
                      onClick={() => play(song, r)}
                    >
                      ▶
                    </button>
                  ) : (
                    <span className="btn play off" aria-hidden="true">↗</span>
                  )}
                  <span className="rtext">
                    <strong>{r.source}</strong> · {r.type}
                    {r.artist && <span className="muted"> · {r.artist}</span>}
                  </span>
                  <a href={r.link} target="_blank" rel="noopener" className="small">
                    Open
                  </a>
                </li>
              ))}
          </ul>
        </section>
      ))}

      <p className="nextsong">
        Next test song: <Link to={`/songs/${next.slug}`}>{next.title} →</Link>
      </p>
    </article>
  );
}
