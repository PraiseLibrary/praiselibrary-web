import { Link, useLocation } from "react-router";

export function meta() {
  return [{ title: "Page not found | Praise Library" }, { name: "robots", content: "noindex" }];
}

export default function NotFound() {
  const { pathname } = useLocation();
  return (
    <>
      <h1>We couldn't find that page</h1>
      <p className="muted">The link may be old or mistyped ({pathname}).</p>
      <p>
        <Link to="/" className="btn">Home</Link> <Link to="/songs" className="btn ghost">All songs</Link>{" "}
        <Link to="?search=1" className="btn ghost">Search</Link>
      </p>
    </>
  );
}
