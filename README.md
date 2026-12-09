# Praise Library: web front end

The new front end for [praiselibrary.com](https://praiselibrary.com), replacing the Bubble app in stages.
The plan and the reasons for each choice are in the project doc `claude/architecture-review-2026-11b.md`.

**Status: Test 1 (does the player survive navigation?).** Three song pages and a list page, with the existing
floating player. Not for public use (pages are marked `noindex`).

## Stack
- React 19 with React Router 8 in framework mode, pre-rendered to static HTML files (`ssr: false` plus `prerender`).
- Supabase stays the database. Test 1 uses a snapshot of three songs (`app/data/test-songs.json`); later steps
  fetch from Supabase at build time.
- Hosted on GitHub Pages for testing; Cloudflare Pages at cutover.

## How the player stays alive
`app/player/cmplayer.js` is the Bubble player script, almost unchanged. It builds its own element on
`document.body` once (`initPlayer()` in `app/root.tsx`). React never renders it, so moving between pages can't
rebuild its iframe or audio element. Pages call `window.CMPlayer.load({ url, title, sub, href })`.

## Commands
```sh
npm ci
npm run dev                                          # local development
BASE_PATH=/praiselibrary-web/ npm run build:pages    # the GitHub Pages build (output: build/client)
npm run build                                        # build for a site served at "/"
```
Pushing to `main` deploys to GitHub Pages (`.github/workflows/deploy-pages.yml`).

## Rules
- Never commit keys or secrets. Supabase's public (publishable) key may be used in the browser; anything else
  stays in Supabase Edge Function secrets.
- Keep song addresses stable: `/songs/<slug>`. Slugs never change once public.
- Design tokens are in `app/app.css` and match the locked design system (navy `#1f2a54`, gold `#c99a37`,
  paper `#faf6ee`, Cormorant Garamond / Inter / JetBrains Mono).
