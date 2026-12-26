// Shapes of the build-time data, shared by pages and the data layer.
export type Book = {
  id: number; key: string; title: string; short: string; description: string | null; publisher: string | null;
  year: number | null; website: string | null; image: string | null; color: string; spine: string; spineInk: "light" | "dark"; sort: number;
  /** False for superseded books, which are not offered for browsing. */ listed: boolean;
  /** Where to buy the printed or digital book, if it can be bought. urlAu replaces url in Australia. */
  buy: { note: string | null; label: string; url: string; urlAu: string | null } | null;
};
export type Resource = {
  id: number; source: string; type: string; title: string; artist: string | null; link: string;
  embed: string | null; blocked: boolean; icon: string; image: string | null; album: string | null; section: string;
};
export type BookEntry = { bookKey: string; bookTitle: string; bookShort: string; number: number | null; page: number | null };
export type Song = {
  id: number; slug: string; title: string; altTitle: string | null; firstLine: string | null; year: number | null;
  description: string | null; composers: string[]; lyricists: string[]; themes: string[]; refs: string[];
  copyright: string | null; key: string | null; books: BookEntry[]; resources: Resource[];
  label: string | null; color: string | null; playUrl: string | null; image: string | null;
  composerLinks: PersonLink[]; albums: AlbumLink[]; lyrics: LyricStep[] | null;
};
export type PersonLink = { id: number; name: string; slug: string };
export type AlbumLink = { id: number; slug: string; title: string; year: number | null; track: string | null; image: string | null };
export type LyricLine = { line_no: number; part_no: number | null; voice: string | null; group_no: number | null; relation: string | null; text: string };
export type LyricStep = { step_no: number; label: string | null; kind: string | null; name: string | null; voice: string | null; group_no: number | null; lines: LyricLine[] };
export type Person = { id: number; slug: string; name: string; kind: string | null; bio: string | null; location: string | null; website: string | null };
export type Album = { id: number; slug: string; title: string; type: string | null; year: number | null; description: string | null; label: string | null; spotify: string | null; cover: string | null; website: string | null; artist: string | null };
export type InfoEntry = { id: number; kind: string; sort: number; yearLabel: string | null; title: string; subtitle: string | null; body: string | null; url: string | null; urlLabel: string | null; status: string | null; icon: string | null };
/** The small version of a song used in lists, cards and search. */
export type Card = Pick<Song, "id" | "slug" | "title" | "firstLine" | "label" | "color" | "image" | "playUrl"> & { composers: string; sources?: string[] };
