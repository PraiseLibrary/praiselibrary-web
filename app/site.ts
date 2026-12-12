// Build settings, fixed at build time by vite.config.ts.
declare const __SITE_URL__: string;
declare const __NOINDEX__: boolean;
// Where the site will finally live (canonical links, sitemap, structured data).
export const SITE_URL: string = __SITE_URL__;
// true while the site is a preview, so search engines don't index it.
export const NOINDEX: boolean = __NOINDEX__;
