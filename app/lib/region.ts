import { useHydrated } from "./hydrated";

/** True when this device's time zone is Australian. Read on the device only; nothing is sent anywhere.
 *  False while the pre-rendered page is loading, so build the page for everyone else first. */
export function useInAustralia() {
  const hydrated = useHydrated();
  if (!hydrated) return false;
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone.startsWith("Australia/"); }
  catch { return false; }
}
