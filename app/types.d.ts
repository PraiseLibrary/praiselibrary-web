type CMPlayerItem = { url: string; title?: string; sub?: string; href?: string };

interface Window {
  CMPlayer?: {
    load: (item: CMPlayerItem | null) => void;
    teardown: () => void;
    onOpen?: (item: CMPlayerItem | null) => void;
    [key: string]: unknown;
  };
}

declare module "*/cmplayer" {
  export function initPlayer(): Window["CMPlayer"] | null;
}
