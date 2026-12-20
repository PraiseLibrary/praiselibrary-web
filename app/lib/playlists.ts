// Browser-only playlists (until sign-in exists). Same storage key and shape as the Bubble site
// (localStorage "pl_lists_v1"), so lists made there carry over once both sites share an address.
//   [{ id, n: name, s: [items] }]
//   item = { s: songId }                                       whole song (plays its default recording)
//        | { s, r: resourceId, d: "source · type", t: type, u: url }   one particular recording
// Extra fields added here (ignored by the Bubble site): g slug, ti title, l book label, i image, c composers, pu song's default play url.
import { useEffect, useState } from "react";

export type PItem = { s: number; r?: number; d?: string; t?: string; u?: string; g?: string; ti?: string; l?: string | null; i?: string | null; c?: string; pu?: string | null };
export type PList = { id: string; n: string; s: PItem[] };

const KEY = "pl_lists_v1";
let memory: PList[] | null = null; // fallback when the browser blocks storage
export let storageBlocked = false;

export const itemKey = (it: PItem) => (it.r ? `${it.s}r${it.r}` : String(it.s));
const safeUrl = (u?: string) => (u && /^https?:\/\//i.test(u) ? u : undefined);

export function loadLists(): PList[] {
  if (memory) return memory;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    // Old Bubble data stored plain song ids; convert them.
    return raw.map((l: PList) => ({ id: String(l.id), n: String(l.n || "Playlist"), s: (l.s || []).map((x: PItem | number) => (typeof x === "number" ? { s: x } : x)) }));
  } catch {
    storageBlocked = true;
    memory = memory || [];
    return memory;
  }
}
function save(lists: PList[]) {
  try { localStorage.setItem(KEY, JSON.stringify(lists)); memory = null; }
  catch { storageBlocked = true; memory = lists; }
  window.dispatchEvent(new Event("pl-lists"));
}

export function createList(name: string): PList {
  const lists = loadLists();
  const l = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: name.trim().slice(0, 80) || "My playlist", s: [] };
  save([...lists, l]);
  return l;
}
export function deleteList(id: string) { save(loadLists().filter((l) => l.id !== id)); }
export function renameList(id: string, name: string) { save(loadLists().map((l) => (l.id === id ? { ...l, n: name.trim().slice(0, 80) || l.n } : l))); }
/** Adds an item; returns false if it was already there. */
export function addItem(id: string, item: PItem): boolean {
  const lists = loadLists();
  const l = lists.find((x) => x.id === id);
  if (!l) return false;
  const clean = { ...item, u: safeUrl(item.u), pu: safeUrl(item.pu ?? undefined) ?? null };
  if (l.s.some((x) => itemKey(x) === itemKey(clean))) return false;
  l.s.push(clean);
  save(lists);
  return true;
}
export function removeItem(id: string, key: string) { save(loadLists().map((l) => (l.id === id ? { ...l, s: l.s.filter((x) => itemKey(x) !== key) } : l))); }
export function moveItem(id: string, key: string, by: -1 | 1) {
  save(loadLists().map((l) => {
    if (l.id !== id) return l;
    const s = [...l.s], i = s.findIndex((x) => itemKey(x) === key), j = i + by;
    if (i < 0 || j < 0 || j >= s.length) return l;
    [s[i], s[j]] = [s[j], s[i]];
    return { ...l, s };
  }));
}
/** Fills in titles, slugs and play links for items saved by the Bubble site (ids only). */
export function fillDetails(id: string, details: Map<number, Partial<PItem>>) {
  save(loadLists().map((l) => (l.id !== id ? l : { ...l, s: l.s.map((x) => (x.ti && x.g ? x : { ...x, ...details.get(x.s) })) })));
}

/** React hook: the current lists, kept in step across tabs and components. */
export function useLists(): PList[] {
  const [lists, setLists] = useState<PList[]>([]);
  useEffect(() => {
    const read = () => setLists(loadLists());
    read();
    window.addEventListener("pl-lists", read);
    window.addEventListener("storage", read);
    return () => { window.removeEventListener("pl-lists", read); window.removeEventListener("storage", read); };
  }, []);
  return lists;
}
