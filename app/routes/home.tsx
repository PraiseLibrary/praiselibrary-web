import { Link, useLoaderData } from "react-router";
import { songCards } from "../data/songs";

export function meta() {
  return [
    { title: "Praise Library – React test" },
    { name: "description", content: "Test site for moving Praise Library off Bubble." },
  ];
}

// Runs at build time; the result is saved with the pre-rendered page.
export function loader() {
  return { songs: songCards() };
}

export default function Home() {
  const { songs } = useLoaderData<typeof loader>();
  return (
    <>
      <p className="label">Test songs</p>
      <h1>Pick a song, press play, then move around</h1>
      <p className="muted">
        Start any recording, then go list → song → song → list, use Back and Forward, and open
        Search. The sound should never stop or restart.
      </p>
      <ul className="cards">
        {songs.map((s) => (
          <li key={s.id} className="card">
            <Link to={`/songs/${s.slug}`}>
              <span className="chip" style={{ background: s.book_color ?? undefined }}>
                {s.book_label}
              </span>
              <strong className="title">{s.title}</strong>
              {s.first_line && <span className="muted">{s.first_line}</span>}
              <span className="muted small">{s.playable} playable recordings</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
