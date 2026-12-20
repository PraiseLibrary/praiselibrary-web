import { useEffect, useState } from "react";

/** false while React takes over the pre-rendered page, true afterwards. Use it before showing anything
 *  that depends on the address's ?query (pre-rendered pages never have one) or on this browser. */
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}
