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

## Addresses (must not change)
`/song/<slug>/`, `/books/<key>/`, `/bible/<chapter>/`, `/bible/`, `/songs/`, `/`. Slugs never change once public.

## Rules
- Never commit keys or secrets. Supabase's public (publishable) key may be used in the browser; anything else
  stays in Supabase Edge Function secrets.
- Keep song addresses stable: `/songs/<slug>`. Slugs never change once public.
- Design tokens are in `app/app.css` and match the locked design system (navy `#1f2a54`, gold `#c99a37`,
  paper `#faf6ee`, Cormorant Garamond / Inter / JetBrains Mono).
