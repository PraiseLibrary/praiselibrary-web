import { ASSET_URL, NOINDEX, SITE_URL } from "../site";

/** Standard <head> tags for a page. `path` is the public address, e.g. "/song/abc/". */
export function seo({ title, description, path, image }: { title: string; description: string; path: string; image?: string | null }) {
  const url = SITE_URL + path;
  const tags: Record<string, string>[] = [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "Praise Library" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { name: "twitter:card", content: image ? "summary" : "summary_large_image" },
  ];
  if (image) tags.push({ property: "og:image", content: image });
  else tags.push( // the brand's link-preview picture
    { property: "og:image", content: `${ASSET_URL}/brand/share.png` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: "Praise Library, Christadelphian Song Resources" },
  );
  if (NOINDEX) tags.push({ name: "robots", content: "noindex" });
  return tags;
}

/** JSON-LD for a breadcrumb trail. */
export function breadcrumbLd(crumbs: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: SITE_URL + c.path })),
  };
}
