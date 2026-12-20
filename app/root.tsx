import { useCallback, useEffect, useState } from "react";
import {
  Link,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router";
import { initPlayer } from "./player/cmplayer";
import { useHydrated } from "./lib/hydrated";
import { useRenamedRedirect } from "./lib/renamed";
import { SearchPopup } from "./components/SearchPopup";
import { CONTACT } from "./config";
import "./app.css";

export function links() {
  return [
    { rel: "icon", href: `${import.meta.env.BASE_URL}favicon.svg`, type: "image/svg+xml" },
    { rel: "manifest", href: `${import.meta.env.BASE_URL}manifest.webmanifest` },
    { rel: "apple-touch-icon", href: `${import.meta.env.BASE_URL}apple-touch-icon.png` },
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
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#1f2a54" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Praise Library" />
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

// Pages are static, so only reload page data when the address itself changes
// (not when ?search=1 opens or closes the search popup).
export function shouldRevalidate({ currentUrl, nextUrl }: { currentUrl: URL; nextUrl: URL }) {
  return currentUrl.pathname !== nextUrl.pathname;
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const hydrated = useHydrated();
  const searchOpen = hydrated && params.get("search") === "1";

  // Start the player once. It lives outside React (on document.body), so nothing React renders
  // can rebuild it. "Open song page" in the player navigates inside the site.
  useEffect(() => {
    const P = initPlayer();
    if (P) P.onOpen = (item: { href?: string } | null) => { if (item?.href) navigate(item.href); };
  }, [navigate]);

  // Installable app and offline use (see public/sw.js). Not in development, where it would cache stale code.
  useEffect(() => {
    if (!import.meta.env.DEV && "serviceWorker" in navigator) {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {});
    }
  }, []);

  // The search popup is part of the address (?search=1), so the phone's Back button closes it.
  const openSearch = useCallback(() => {
    const p = new URLSearchParams(location.search);
    p.set("search", "1");
    navigate({ pathname: location.pathname, search: `?${p}` }, { preventScrollReset: true });
  }, [location, navigate]);
  const closeSearch = useCallback(() => {
    if (location.key !== "default") navigate(-1);
    else {
      const p = new URLSearchParams(location.search);
      p.delete("search");
      navigate({ pathname: location.pathname, search: p.size ? `?${p}` : "" }, { replace: true, preventScrollReset: true });
    }
  }, [location, navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !searchOpen && !/input|textarea|select/i.test(t.tagName)) { e.preventDefault(); openSearch(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openSearch, searchOpen]);

  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header className="top">
        <div className="top-in">
          <Link to="/" className="brand" aria-label="Praise Library home">
            <span className="brand-mark" aria-hidden="true">♪</span> Praise Library
          </Link>
          <nav className="topnav" aria-label="Main">
            <NavLink to="/songs">Songs</NavLink>
            <NavLink to="/bible">By Bible</NavLink>
            <NavLink to="/playlists" className="hide-xs">Playlists</NavLink>
          </nav>
          <button type="button" className="searchbtn" onClick={openSearch} aria-label="Search songs">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <span>Search</span>
          </button>
        </div>
      </header>
      <main id="main" className="page">
        <Outlet />
      </main>
      <Footer />
      {searchOpen && <SearchPopup onClose={closeSearch} />}
    </>
  );
}

function InstallButton() {
  const [prompt, setPrompt] = useState<any>(null);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
    if (standalone) return;
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const h = (e: Event) => { e.preventDefault(); setPrompt(e); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  if (prompt) return <button type="button" className="btn ghost" onClick={() => { prompt.prompt(); setPrompt(null); }}>Add Praise Library to your home screen</button>;
  if (ios) return <p className="muted small">On iPhone: tap Share, then “Add to Home Screen” to keep Praise Library on your phone. It works with a weak signal.</p>;
  return null;
}

function Footer() {
  return (
    <footer className="foot">
      <p>
        Praise Library is a free, community-run library of Christadelphian song resources. It links to recordings,
        backing tracks, sheet music and lyrics hosted by their owners; it does not host audio.
      </p>
      <p>
        <Link to="/songs">All songs</Link> · <Link to="/bible">By Bible chapter</Link> · <Link to="/albums">Albums</Link> ·{" "}
        <Link to="/composers">Composers</Link> · <Link to="/playlists">Playlists</Link> · <Link to="/about">About</Link> ·{" "}
        <Link to="/privacy">Privacy</Link>
      </p>
      <p>
        Suggest a song or report a problem: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
      </p>
      <InstallButton />
      <p className="muted small">Bible text quoted on this site is from the King James Version (public domain).</p>
    </footer>
  );
}

export function ErrorBoundary({ error }: { error: unknown }) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  useRenamedRedirect();
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  if (offline && !notFound) {
    return (
      <main className="page">
        <title>Offline | Praise Library</title>
        <h1>You're offline</h1>
        <p className="muted">This page hasn't been saved on this device yet. Pages you've opened before, the book lists and All songs still work without a signal.</p>
        <p><a className="btn" href={import.meta.env.BASE_URL}>Home</a> <a className="btn ghost" href={`${import.meta.env.BASE_URL}songs/`}>All songs</a></p>
      </main>
    );
  }
  return (
    <main className="page">
      <title>{notFound ? "Page not found | Praise Library" : "Something went wrong | Praise Library"}</title>
      <meta name="robots" content="noindex" />
      <h1>{notFound ? "We couldn't find that page" : "Something went wrong"}</h1>
      <p className="muted">{notFound ? "The link may be old or mistyped." : "Please try again in a moment."}</p>
      <p>
        <a className="btn" href={import.meta.env.BASE_URL}>Go to the home page</a>
      </p>
    </main>
  );
}
