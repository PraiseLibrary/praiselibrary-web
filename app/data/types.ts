// Shapes of the build-time data, shared by pages and the data layer.
export type Book = {
  id: number; key: string; title: string; short: string; description: string | null; publisher: string | null;
  year: number | null; website: string | null; image: string | null; color: string; spine: string; spineInk: "light" | "dark"; sort: number;
};
export type Resource = {
  id: number; source: string; type: string; title: string; artist: string | null; link: string;
  embed: string | null; blocked: boolean; image: string | null; album: string | null; section: string;
};
export type BookEntry = { bookKey: string; bookTitle: string; bookShort: string; number: number | null; page: number | null };
export type Song = {
  id: number; slug: string; title: string; altTitle: string | null; firstLine: string | null; year: number | null;
  description: string | null; composers: string[]; lyricists: string[]; themes: string[]; refs: string[];
  copyright: string | null; key: string | null; books: BookEntry[]; resources: Resource[];
  label: string | null; color: string | null; playUrl: string | null; image: string | null;
};
/** The small version of a song used in lists, cards and search. */
export type Card = Pick<Song, "id" | "slug" | "title" | "firstLine" | "label" | "color" | "image" | "playUrl"> & { composers: string };
