// The songbooks on Home. Tapping a book lifts it off the shelf and opens a preview of its most popular songs;
// tapping it again puts it back (Josh, 26 Dec 2026). No book is open to begin with.
// Each spine is a real link to the book's page, so it still works before the page's code has loaded,
// in a new tab, and for search engines. The previews are all in the page, hidden until opened.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

export type ShelfBook = { key: string; title: string; spine: string; spineInk: string; count: number; top: { slug: string; number: number | null; name: string }[] };

export function BookShelf({ books, t }: { books: ShelfBook[]; t: Record<string, string> }) {
  const [open, setOpen] = useState<string | null>(null);
  const side = useRef<HTMLDivElement>(null);
  const toggle = (key: string) => setOpen((k) => (k === key ? null : key));
  // On phones the preview opens under the shelf, so bring it into view.
  useEffect(() => {
    if (!open || !matchMedia("(max-width: 1040px)").matches) return;
    side.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [open]);
  return (
    <section className="shelf" aria-labelledby="shelf-h">
      <h2 id="shelf-h" className="vh">{t["Books title"] || "Worship books"}</h2>
      <div className="shelf-in wrap">
        <div className="shelf-books">
          {books.map((b, i) => (
            <Link
              key={b.key}
              to={`/books/${b.key}`}
              role="button"
              aria-expanded={open === b.key}
              aria-controls={`preview-${b.key}`}
              className={`bookspine ink-${b.spineInk}${open === b.key ? " open" : ""}`}
              style={{ ["--c" as string]: b.spine, ["--h" as string]: `${[0, 20, 8, 26, 14][i % 5]}px` }}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab or window: let the link work
                e.preventDefault();
                toggle(b.key);
              }}
              onKeyDown={(e) => { if (e.key === " ") { e.preventDefault(); toggle(b.key); } }}
            >
              <span className="bookspine-t">{b.title}</span>
              <span className="bookspine-n">{b.count}<span className="vh"> songs</span></span>
            </Link>
          ))}
        </div>
        <div className="plank plank-under" aria-hidden="true" />
        <div className="shelf-side" ref={side}>
          {books.map((b) => (
            <div key={b.key} id={`preview-${b.key}`} className="spread" hidden={open !== b.key} role="region" aria-label={`${b.title} preview`}>
              <div className={`spread-l ink-${b.spineInk}`} style={{ ["--c" as string]: b.spine }}>
                <h3>{b.title}</h3>
                <p>{b.count} songs</p>
                <Link to={`/books/${b.key}`}>{t["Book preview link"] || "Open the whole book"}</Link>
              </div>
              <div className="spread-r">
                {t["Book preview title"] && <p className="spread-h">{t["Book preview title"]}</p>}
                <ol>
                  {b.top.map((s) => (
                    <li key={s.slug}><Link to={`/song/${s.slug}`}><span className="spread-n">{s.number ?? ""}</span> <span className="spread-t">{s.name}</span></Link></li>
                  ))}
                </ol>
              </div>
            </div>
          ))}
          {t["Books link"] && <Link className="shelf-all" to="/songs" hidden={!!open}>{t["Books link"]}</Link>}
        </div>
      </div>
      <div className="plank plank-full" aria-hidden="true" />
    </section>
  );
}
