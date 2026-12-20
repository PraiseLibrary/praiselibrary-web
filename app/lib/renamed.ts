import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";

/** On a not-found page: if the address is an album or composer link with an old name
 *  (/albums/12-old-title), move to the current address for that id. */
export function useRenamedRedirect() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const m = pathname.match(/\/(albums|composers)\/(\d+)-[^/]*\/?$/);
    if (!m) return;
    fetch(`${import.meta.env.BASE_URL}ids.json`)
      .then((r) => r.json())
      .then((ids: Record<string, Record<string, string>>) => {
        const slug = ids[m[1]]?.[m[2]];
        if (slug && !pathname.includes(`/${slug}`)) navigate(`/${m[1]}/${slug}`, { replace: true });
      })
      .catch(() => {});
  }, [pathname, navigate]);
}
