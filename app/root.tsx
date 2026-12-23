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
import { initWarmup } from "./lib/warmup";
import { initDock } from "./player/dock";
import { initEmbedGuard } from "./player/embedguard";
import { visitorId } from "./lib/play";
import { useHydrated } from "./lib/hydrated";
import { useRenamedRedirect } from "./lib/renamed";
import { Logo } from "./components/Logo";
import { SearchPopup } from "./components/SearchPopup";
import { CONTACT } from "./config";
import "./app.css";
import { usePageViews } from "./lib/analytics";

export function links() {
  return [
    { rel: "icon", href: `${import.meta.env.BASE_URL}favicon.ico`, sizes: "32x32" },
    { rel: "icon", href: `${import.meta.env.BASE_URL}brand/favicon.svg`, type: "image/svg+xml" },
    { rel: "manifest", href: `${import.meta.env.BASE_URL}manifest.webmanifest` },
    { rel: "apple-touch-icon", href: `${import.meta.env.BASE_URL}brand/apple-touch-icon.png` },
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
  usePageViews();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const hydrated = useHydrated();
  const searchOpen = hydrated && params.get("search") === "1";
  const onHome = location.pathname === "/"; // Home has its own big search bar, so the header button would double up

  // Start the player once. It lives outside React (on document.body), so nothing React renders
  // can rebuild it. "Open song page" in the player navigates inside the site.
  useEffect(() => {
    const P = initPlayer();
    initDock();
    initEmbedGuard(visitorId);
    if (P) P.onOpen = (item: { href?: string } | null) => { if (item?.href) navigate(item.href); };
  }, [navigate]);

  // Connect to a recording's host as soon as someone reaches for its Play button.
  useEffect(() => initWarmup(), []);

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
    // Marked as opened here, so Close knows a Back step will return to this page rather than leave the site.
    navigate({ pathname: location.pathname, search: `?${p}` }, { preventScrollReset: true, state: { searchOpenedHere: true } });
  }, [location, navigate]);
  const closeSearch = useCallback(() => {
    if ((location.state as { searchOpenedHere?: boolean } | null)?.searchOpenedHere) navigate(-1);
    else {
      const p = new URLSearchParams(location.search);
      p.delete("search");
      const rest = p.toString(); // (not p.size: missing before iOS 17)
      navigate({ pathname: location.pathname, search: rest ? `?${rest}` : "" }, { replace: true, preventScrollReset: true });
    }
  }, [location, navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !searchOpen && !/input|textarea|select/i.test(t.tagName)) {
        e.preventDefault();
        const big = document.querySelector<HTMLInputElement>(".hs-field input");
        if (big) big.focus(); else openSearch();
      }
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
            <Logo />
          </Link>
          <nav className="topnav" aria-label="Main">
            <NavLink to="/songs">Songs</NavLink>
            <NavLink to="/bible">By Bible</NavLink>
            <NavLink to="/playlists">Playlists</NavLink>
            <NavLink to="/about">About</NavLink>
          </nav>
          {!onHome && <button type="button" className="searchbtn" onClick={openSearch} aria-label="Search songs">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <span>Search</span>
          </button>}
        </div>
      </header>
      <main id="main" className="page">
        <Outlet />
      </main>
      <Footer />
      <TabBar />
      {searchOpen && <SearchPopup onClose={closeSearch} />}
    </>
  );
}

/** Phone tab bar (as on the Bubble site): always in reach of a thumb. Hidden on wider screens. */
function TabBar() {
  const tabs: [string, string, React.ReactNode][] = [
    ["/", "Home", <path key="h" d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />],
    ["/songs", "Songs", <path key="s" d="M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z" />],
    ["/bible", "By Bible", <path key="b" d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z" />],
    ["/playlists", "Playlists", <path key="p" d="M4 6h12M4 12h12M4 18h8M18 14v6l4-3z" />],
    ["/about", "About", <path key="a" d="M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20zM12 16v-5M12 8h.01" />],
  ];
  return (
    <nav className="tabbar" aria-label="Sections">
      {tabs.map(([to, label, icon]) => (
        <NavLink key={to} to={to} end={to === "/"} className="tab">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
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
      <Link to="/" className="brand" aria-label="Praise Library home"><Logo /></Link>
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
        <p className="brand"><Logo /></p>
        <title>Offline | Praise Library</title>
        <h1>You're offline</h1>
        <p className="muted">This page hasn't been saved on this device yet. Pages you've opened before, the book lists and All songs still work without a signal.</p>
        <p><a className="btn" href={import.meta.env.BASE_URL}>Home</a> <a className="btn ghost" href={`${import.meta.env.BASE_URL}songs/`}>All songs</a></p>
      </main>
    );
  }
  return (
    <main className="page">
      <p className="brand"><Logo /></p>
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
