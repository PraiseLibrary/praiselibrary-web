// Wraps every page so that a page that can't load (not found, offline and never saved, or an error)
// shows its message inside the normal layout: the header, tab bar, search and player stay put, and
// the links below move within the app instead of reloading (which would stop the player).
import { isRouteErrorResponse, Link, Outlet, useLocation } from "react-router";
import { useHydrated } from "../lib/hydrated";
import { useRenamedRedirect } from "../lib/renamed";

export default function Shell() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: { error: unknown }) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  const hydrated = useHydrated();
  const { pathname } = useLocation();
  useRenamedRedirect();
  const offline = hydrated && !navigator.onLine;
  if (offline && !notFound) {
    return (
      <>
        <title>Offline | Praise Library</title>
        <h1>You're offline</h1>
        <p className="muted">This page hasn't been saved on this device yet. Pages you've opened before, the book lists, All songs and search still work without a signal.</p>
        <p><Link className="btn" to="/">Home</Link> <Link className="btn ghost" to="/songs">All songs</Link> <Link className="btn ghost" to="?search=1">Search</Link></p>
      </>
    );
  }
  return (
    <>
      <title>{notFound ? "Page not found | Praise Library" : "Something went wrong | Praise Library"}</title>
      <meta name="robots" content="noindex" />
      <h1>{notFound ? "We couldn't find that page" : "Something went wrong"}</h1>
      <p className="muted">{notFound ? `The link may be old or mistyped${hydrated ? ` (${pathname})` : ""}.` : "Please check your connection and try again."}</p>
      <p>
        <Link className="btn" to="/">Home</Link> <Link className="btn ghost" to="/songs">All songs</Link>{" "}
        <Link className="btn ghost" to="?search=1">Search</Link>
        {!notFound && <> <button type="button" className="btn ghost" onClick={() => location.reload()}>Try again</button></>}
      </p>
    </>
  );
}
