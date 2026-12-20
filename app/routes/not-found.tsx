import { Link, useLocation } from "react-router";
import { useHydrated } from "../lib/hydrated";
import { useRenamedRedirect } from "../lib/renamed";

export function meta() {
  return [{ title: "Page not found | Praise Library" }, { name: "robots", content: "noindex" }];
}

export default function NotFound() {
  const { pathname } = useLocation();
  const hydrated = useHydrated();
  useRenamedRedirect();
  return (
    <>
      <h1>We couldn't find that page</h1>
      <p className="muted">The link may be old or mistyped{hydrated ? ` (${pathname})` : ""}.</p>
      <p>
        <Link to="/" className="btn">Home</Link> <Link to="/songs" className="btn ghost">All songs</Link>{" "}
        <Link to="?search=1" className="btn ghost">Search</Link>
      </p>
    </>
  );
}
