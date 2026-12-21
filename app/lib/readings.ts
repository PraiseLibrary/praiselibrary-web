// Daily Bible readings (Bible Companion plan, from cm_daily_readings) and the songs that go with them.
import { useEffect, useState } from "react";
import type { Card } from "../data/types";
import type { Index } from "./localSearch";
import { rpc } from "./supabase";

export type Reading = { reading_no: number; label: string; song_count: number; date_label: string; testament?: string };

export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The chapters a reading covers: "Revelation 3–4" → Revelation 3, Revelation 4; "Psalm 23" → Psalm 23;
 *  "Ruth 4–1 Samuel 2" (crossing books) → Ruth 4 and 1 Samuel 1–2 can't be expanded without chapter counts,
 *  so only the named end chapters are used. */
export function chaptersOf(label: string): string[] {
  const t = label.replace(/\s+/g, " ").trim().replace(/^Psalms\b/, "Psalm");
  const m = t.match(/^(.+?) (\d+)(?::\d+(?:[-–]\d+)?)?(?:\s*[-–]\s*(?:(.+?) )?(\d+))?$/);
  if (!m) return [t];
  const [, book, a, book2, b] = m;
  const from = Number(a);
  if (!b) return [`${book} ${from}`];
  if (book2 && book2 !== book) return [`${book} ${from}`, `${book2} ${b}`];
  const to = Number(b);
  if (!(to >= from) || to - from > 40) return [`${book} ${from}`];
  return Array.from({ length: to - from + 1 }, (_, i) => `${book} ${from + i}`);
}

/** Songs for a reading, from the search index saved on the phone (no database call; works offline). */
export function songsForReading(idx: Index, label: string): Card[] {
  const want = new Set(chaptersOf(label));
  return idx.songs
    .filter((e) => e.r.split(",").some((x) => want.has(x.trim().replace(/:.*$/, ""))))
    .map((e) => ({ id: e.i, slug: e.s, title: e.t, firstLine: e.f || null, label: e.l || null, color: e.k || null, image: e.a || null, playUrl: e.p || null, composers: e.n }));
}

export function useReadings(day: string) {
  const [rows, setRows] = useState<Reading[] | null>(null);
  useEffect(() => {
    if (!day) return; // not known until the page is running in the browser
    let live = true;
    rpc<Reading[]>("cm_daily_readings", { p_date: day }).then((r) => live && setRows(r)).catch(() => live && setRows((old) => old ?? []));
    return () => { live = false; };
  }, [day]);
  return rows;
}
