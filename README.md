# Praise Library: web front end

The new front end for [praiselibrary.com](https://praiselibrary.com), replacing the Bubble app in stages.
The plan and the reasons for each choice are in the project doc `claude/architecture-review-2026-11b.md`.

**Status: migration step 2, the song site.** Every song, book and Bible-chapter page, at the same addresses as
the old song site (`songs.praiselibrary.com`), with the floating player, live search and the full song page.
The preview runs on GitHub Pages and is marked `noindex` until cutover.

## Stack
- React 19 with React Router 8 in framework mode, pre-rendered to static HTML files (`ssr: false` plus `prerender`).
- Supabase stays the database. `npm run data` downloads the public views into `data/cache/` before each build
  (GitHub Actions does this daily); every page is then pre-rendered from that data (`app/data/db.server.ts`).
  Search runs live in the browser through the same Supabase function the Bubble site uses (`cm_search_songs_v3`).
- Hosted on GitHub Pages for testing; Cloudflare Pages at cutover.

## How the player stays alive
`app/player/cmplayer.js` is the Bubble player script, almost unchanged. It builds its own element on
`document.body` once (`initPlayer()` in `app/root.tsx`). React never renders it, so moving between pages can't
rebuild its iframe or audio element. Pages call `window.CMPlayer.load({ url, title, sub, href })`.

## Commands
```sh
npm ci
npm run data            # download song data from Supabase (or: npm run data:fixture for the offline sample)
npm run dev             # local development
npm run build           # pre-render every page into build/client, plus sitemap.xml, robots.txt and llms.txt
# GitHub Pages preview: BASE_PATH=/praiselibrary-web/ NOINDEX=1 npm run build
```
Pushing to `main` deploys to GitHub Pages (`.github/workflows/deploy-pages.yml`).

## Faster starts
Play buttons carry `data-warm="<address>"`; `app/lib/warmup.ts` connects to that host on hover, touch or focus.
Add the attribute to any new Play button.

## Addresses (must not change)
`/song/<slug>/`, `/books/<key>/`, `/bible/<chapter>/`, `/bible/`, `/songs/`, `/`. Slugs never change once public.
Albums and composers: `/albums/<id>-<name>/`, `/composers/<id>-<name>/`. The id is what counts: if a name is corrected,
the old address finds the new one through `ids.json`.
Also `/about/`, `/privacy/`, `/playlists/` (browser-only) and `/search/`; the last two are not in the sitemap.

## Features and where they live
- Search: boxes show a quick list as you type; Enter or "See all results" opens every match at `/search/?q=` (`app/routes/search.tsx`).
- Browse filters (book, theme, Bible book, resource type, playable): `app/routes/songs.tsx`, kept in the address.
- Playlists (browser only, same storage as the Bubble site): `app/lib/playlists.ts`, queue `app/lib/queue.ts`.
- Lyrics: only songs cleared for display (`cm_lyrics_cleared_songs()`, then `cm_song_lyrics`) are downloaded and shown.
- About: Supabase table `Info Entries` (principles, roadmap, sources). Song for the Day: chosen at each daily build.

## Rules
- Never commit keys or secrets. Supabase's public (publishable) key may be used in the browser; anything else
  stays in Supabase Edge Function secrets.
- Keep song addresses stable: `/songs/<slug>`. Slugs never change once public.
- Design tokens are in `app/app.css`: navy `#1f2a54`, gold `#c99a37`, paper `#faf6ee`, terracotta `#b9502f` for small touches,
  Cormorant Garamond for headings and Inter for everything else (the "Illuminated" look, 26 Dec 2026). Use the `--cut-*`
  shapes for buttons and pictures, and `app/components/Icons.tsx` for icons.

## Pictures on Home
- Topics: `public/topics/<slug>.webp`, 374 x 340 with a see-through background; the list and links are in `app/lib/topics.ts`.
  The December 2026 pictures are placeholders. To swap in a painting, replace the file and keep its name.
- The tiles stay cream in dark mode, because the pictures are painted on white paper.
