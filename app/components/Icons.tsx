// The site's line icons, drawn as one set (24 x 24, rounded ends). Colour comes from the text around them.
const PATHS = {
  // Kinds of resource, on song pages
  listen: "M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z",
  backing: "M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 0 0-7 0v5A3.5 3.5 0 0 0 12 15zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6",
  piano: "M3 5h18v14H3zM9 5v14M15 5v14M7 5v8h4V5M13 5v8h4V5",
  lyrics: "M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7",
  sheet: "M6 3h9l4 4v14H6zM15 3v4h4M11 16.6v-5l4.6-1.1v5M11 16.6a1.4 1.4 0 1 1-2.8 0a1.4 1.4 0 0 1 2.8 0zM15.6 15.5a1.4 1.4 0 1 1-2.8 0a1.4 1.4 0 0 1 2.8 0z",
  instrumental: "M7.2 3.5C4.5 8 4.5 14 8.5 18h7c4-4 4-10 1.3-14.5M5.5 7.5h13M9.8 7.5V18M12 7.5V18M14.2 7.5V18M8.5 18l-1 2.8h9l-1-2.8",
  vocal: "M12.2 7.8a3.2 3.2 0 1 1-6.4 0a3.2 3.2 0 0 1 6.4 0zM3 20c0-3.6 2.6-5.8 6-5.8s6 2.2 6 5.8M15.8 4.8a3.2 3.2 0 0 1 0 6M17.5 14.6c2.2.7 3.5 2.6 3.5 5.4",
  // Getting around
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  songs: "M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z",
  bible: "M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z",
  playlists: "M4 6h12M4 12h12M4 18h8M18 14v6l4-3z",
  about: "M12 21.5a9.5 9.5 0 1 1 0-19 9.5 9.5 0 0 1 0 19zM12 16v-5M12 8h.01",
  // Buttons
  search: "M18 11a7 7 0 1 1-14 0a7 7 0 0 1 14 0zM16.2 16.2L20.5 20.5",
  add: "M4 6h13M4 12h8M4 18h8M18 12.5v8M14 16.5h8",
  share: "M12 15V4M8 7.5l4-4 4 4M5 12v7.5h14V12",
  again: "M20 12a8 8 0 1 1-2.4-5.7M20 3.5V8h-4.5",
  out: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  prev: "M14.5 5.5L8 12l6.5 6.5",
  next: "M9.5 5.5L16 12l-6.5 6.5",
  down: "M6 9.5l6 6 6-6",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, width = 1.8 }: { name: IconName; size?: number; width?: number }) {
  return (
    <svg className="ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
