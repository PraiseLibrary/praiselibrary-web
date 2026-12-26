import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

// Song, book and Bible addresses match the old song site (songs.praiselibrary.com) so links and
// search results keep working. Albums and composers use "<id>-<name>" so a corrected name never breaks a link.
// Every page sits inside routes/shell.tsx, whose error message keeps the header, tab bar and player.
export default [
  layout("routes/shell.tsx", [
    index("routes/home.tsx"),
    route("songs", "routes/songs.tsx"),
    route("search", "routes/search.tsx"),
    route("song/:slug", "routes/song.tsx"),
    route("books/:key", "routes/book.tsx"),
    route("bible", "routes/bible.tsx"),
    route("bible/:ref", "routes/bible-chapter.tsx"),
    route("albums", "routes/albums.tsx"),
    route("albums/:slug", "routes/album.tsx"),
    route("composers", "routes/composers.tsx"),
    route("composers/:slug", "routes/composer.tsx"),
    route("playlists", "routes/playlists.tsx"),
    route("about", "routes/about.tsx"),
    route("privacy", "routes/privacy.tsx"),
    // Donate is hidden until online giving opens (action 35). Uncomment, and add "/donate" back to allPaths and the footer.
    // route("donate", "routes/donate.tsx"),
    route("*", "routes/not-found.tsx"),
  ]),
] satisfies RouteConfig;
