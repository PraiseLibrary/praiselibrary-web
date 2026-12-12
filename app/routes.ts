import { type RouteConfig, index, route } from "@react-router/dev/routes";

// Addresses match the old song site (songs.praiselibrary.com) so links and search results keep working.
export default [
  index("routes/home.tsx"),
  route("songs", "routes/songs.tsx"),
  route("song/:slug", "routes/song.tsx"),
  route("books/:key", "routes/book.tsx"),
  route("bible", "routes/bible.tsx"),
  route("bible/:ref", "routes/bible-chapter.tsx"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
