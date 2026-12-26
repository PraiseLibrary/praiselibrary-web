import { useId, useRef } from "react";
import { Link } from "react-router";
import { Art } from "./SongRow";
import { Icon } from "./Icons";

export type CoverItem = { key: string | number; to: string; title: string; sub?: string | null; image: string | null; color?: string | null; label?: string | null };

/** A row of covers that swipes on a phone and has arrow buttons on wider screens. */
export function CoverRow({ title, items, link, small }: { title: React.ReactNode; items: CoverItem[]; link?: { to: string; text: string }; small?: boolean }) {
  const row = useRef<HTMLUListElement>(null);
  const id = useId();
  if (!items.length) return null;
  const slide = (d: number) => {
    const r = row.current;
    if (r) r.scrollBy({ left: d * r.clientWidth * 0.6, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <section className={`coverrow${small ? " small-covers" : ""}`} aria-labelledby={id}>
      <div className="wrap rowhead">
        <h2 id={id}>{title}</h2>
        <div className="rowhead-end">
          {link && <Link to={link.to}>{link.text}</Link>}
          {items.length > 4 && (
            <span className="arrows">
              <button type="button" className="iconbtn outline" aria-label="Back along the row" onClick={() => slide(-1)}><Icon name="prev" size={20} width={2} /></button>
              <button type="button" className="iconbtn outline" aria-label="Further along the row" onClick={() => slide(1)}><Icon name="next" size={20} width={2} /></button>
            </span>
          )}
        </div>
      </div>
      <ul className="covers" ref={row}>
        {items.map((a) => (
          <li key={a.key}>
            <Link to={a.to} className="covercard">
              <Art src={a.image} color={a.color} label={a.label} size={small ? 88 : 110} />
              <span className="covercard-t">{a.title}</span>
              {a.sub && <span className="covercard-s">{a.sub}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
