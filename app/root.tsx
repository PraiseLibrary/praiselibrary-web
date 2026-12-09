import { useEffect, useState } from "react";
import {
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useNavigate,
} from "react-router";
import { initPlayer } from "./player/cmplayer";
import { songCards } from "./data/songs";
import "./app.css";

export function links() {
  return [
    { rel: "preconnect", href: "https://fonts.googleapis.com" },
    { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
    {
      rel: "stylesheet",
      href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap",
    },
  ];
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);

  // Start the player once. It lives outside React (on document.body), so nothing React renders
  // can rebuild it. "Open song page" in the player navigates inside the app.
  useEffect(() => {
    const P = initPlayer();
    if (P) P.onOpen = (item: { href?: string } | null) => item?.href && navigate(item.href);
  }, [navigate]);

  return (
    <>
      <header className="top">
        <Link to="/" className="brand">Praise Library</Link>
        <span className="tag">React test site</span>
        <button type="button" className="btn ghost" onClick={() => setSearchOpen(true)}>
          Search
        </button>
      </header>
      <main className="page">
        <Outlet />
      </main>
      <TestPanel />
      {searchOpen && <SearchPopup onClose={() => setSearchOpen(false)} />}
    </>
  );
}

function SearchPopup({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const results = songCards().filter((s) =>
    `${s.title} ${s.first_line} ${s.book_label}`.toLowerCase().includes(q.toLowerCase().trim()),
  );
  return (
    <div className="pop-bg" onClick={onClose}>
      <div className="pop" role="dialog" aria-label="Search" onClick={(e) => e.stopPropagation()}>
        <input
          autoFocus
          className="input"
          placeholder="Search the three test songs"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <ul className="list">
          {results.map((s) => (
            <li key={s.id}>
              <Link to={`/songs/${s.slug}`} onClick={onClose}>
                <strong>{s.title}</strong> <span className="muted">{s.book_label}</span>
              </Link>
            </li>
          ))}
        </ul>
        <button type="button" className="btn ghost" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// Shows what Test 1 checks: how many player frames exist, and that the page was never reloaded.
function TestPanel() {
  const location = useLocation();
  const [navs, setNavs] = useState(0);
  const [frames, setFrames] = useState("–");
  const [since, setSince] = useState("");
  useEffect(() => {
    setNavs((n) => n + 1);
    const t = setTimeout(() => {
      const players = document.querySelectorAll(".cmp").length;
      const media = document.querySelectorAll(".cmp-media iframe, .cmp-media audio").length;
      setFrames(`${players} player, ${media} media frame`);
    }, 300);
    return () => clearTimeout(t);
  }, [location.key]);
  useEffect(() => {
    setSince(new Date().toLocaleTimeString());
  }, []);
  return (
    <aside className="testpanel" aria-label="Test information">
      Test 1 · page loaded {since} · {navs - 1} in-app moves · {frames}
    </aside>
  );
}
