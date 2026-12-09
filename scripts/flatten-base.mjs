// After `react-router build` with a basename (e.g. /praiselibrary-web/ on GitHub Pages), the
// pre-rendered pages land in build/client/<basename>/ while the assets stay in build/client/assets.
// GitHub Pages serves the repo at /<basename>/ already, so move the pages up one level.
// The SPA fallback (build/client/index.html) becomes 404.html, which GitHub Pages serves for
// any address that has no pre-rendered page.
import { cpSync, existsSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";

const base = (process.env.BASE_PATH || "/").replace(/^\/|\/$/g, "");
const client = "build/client";

if (existsSync(join(client, "index.html"))) {
  renameSync(join(client, "index.html"), join(client, "404.html"));
}
if (base && existsSync(join(client, base))) {
  cpSync(join(client, base), client, { recursive: true });
  rmSync(join(client, base), { recursive: true, force: true });
}
console.log(`Flattened pre-rendered pages for base "/${base}"`);
