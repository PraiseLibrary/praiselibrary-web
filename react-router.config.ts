import type { Config } from "@react-router/dev/config";
import { songs } from "./app/data/songs";

// Static site: every page is pre-rendered to an HTML file at build time, so search engines
// (and visitors with JavaScript off) get real content. After the first page loads, navigation
// happens in the browser, which keeps the player alive.
export default {
  ssr: false,
  // BASE_PATH is "/praiselibrary-web/" on GitHub Pages; "/" on a custom domain.
  basename: process.env.BASE_PATH || "/",
  prerender: ["/", ...songs.map((s) => `/songs/${s.slug}`)],
} satisfies Config;
