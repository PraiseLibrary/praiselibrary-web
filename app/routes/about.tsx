import { Link, useLoaderData } from "react-router";
import { db } from "../data/db.server";
import { seo } from "../lib/seo";
import { SourceIcon } from "../components/SourceIcon";
import { CONTACT } from "../config";

// Content comes from the Supabase table "Info Entries" (kinds: principle, roadmap, source_site),
// the same entries the Bubble About page uses, so wording changes need no code.
export function loader() {
  const { info, songs } = db();
  return {
    principles: info.filter((i) => i.kind === "principle"),
    roadmap: info.filter((i) => i.kind === "roadmap"),
    sources: info.filter((i) => i.kind === "source_site"),
    count: songs.length,
  };
}

export function meta() {
  return seo({
    title: "About Praise Library",
    description: "Why Praise Library exists, the principles it follows, what is coming next, and the sites whose resources it links to.",
    path: "/about/",
  });
}

const STATUS: Record<string, string> = { done: "Done", next: "Next up", later: "Later", exploring: "Exploring" };

export default function About() {
  const { principles, roadmap, sources, count } = useLoaderData<typeof loader>();
  return (
    <article className="about">
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Praise Library</Link> › <span aria-current="page">About</span></nav>
      <h1>About Praise Library</h1>
      <blockquote className="verse">
        “Not forsaking the assembling of ourselves together, as the manner of some is: but exhorting one another: and so much the more, as ye see the day approaching.”
        <cite>Hebrews 10:25 (KJV)</cite>
      </blockquote>
      <p className="lead">
        Praise Library brings together {count} hymns and worship songs used by Christadelphian ecclesias, with links to the
        recordings, backing tracks, sheet music and lyrics their owners have shared, and the Bible passages each song draws on.
      </p>

      {principles.length > 0 && (
        <section>
          <h2 className="label">What guides us</h2>
          <ul className="principles">
            {principles.map((p) => <li key={p.id}><strong>{p.title}</strong> {p.body}</li>)}
          </ul>
        </section>
      )}

      {roadmap.length > 0 && (
        <section>
          <h2 className="label">Roadmap</h2>
          <ol className="timeline">
            {roadmap.map((r) =>
              r.status === "phase" ? (
                <li key={r.id} className="phase"><span className="phase-name">{r.yearLabel}</span> <strong>{r.title}</strong>{r.body && <p className="muted">{r.body}</p>}</li>
              ) : (
                <li key={r.id} className={`step st-${r.status || "done"}`}>
                  <span className="when">{r.status === "done" ? r.yearLabel : STATUS[r.status || ""] || r.yearLabel}</span>
                  <span><strong>{r.title}</strong>{r.body && <span className="muted"> {r.body}</span>}</span>
                </li>
              ),
            )}
          </ol>
        </section>
      )}

      {sources.length > 0 && (
        <section>
          <h2 className="label">Where the resources come from</h2>
          <p className="muted">Praise Library links to resources hosted by their owners. It does not host audio. Thank you to:</p>
          <ul className="songlist">
            {sources.map((s) => (
              <li key={s.id} className="songrow">
                <SourceIcon k={s.icon || ""} size={24} />
                <span className="songrow-text">
                  {s.url ? <a href={s.url} target="_blank" rel="noopener" className="songrow-title">{s.title}</a> : <span className="songrow-title">{s.title}</span>}
                  <span className="songrow-sub">{[s.subtitle, s.body].filter(Boolean).join(" · ")}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="label">Contact</h2>
        <p>Suggest a song or a recording, report a problem, or ask about permissions: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
        <p><Link to="/privacy">Privacy</Link></p>
      </section>
    </article>
  );
}
