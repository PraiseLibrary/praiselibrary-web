// "Add to home screen", shared by the phone banner and the footer button.
// Android/Chrome sends beforeinstallprompt, which we keep so our own button can open the install dialog.
// iPhone and iPad have no such event: all a page can do is say where the menu item is.
import { useSyncExternalStore } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let prompt: InstallPrompt | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((f) => f());

// Listen as soon as the code loads: Chrome sends the event once, and it can arrive before any component mounts.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e as InstallPrompt; changed(); });
  window.addEventListener("appinstalled", () => { installed = true; prompt = null; changed(); });
}

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/** "prompt": we can open the install dialog. "ios": show instructions. null: installed, or can't be. */
function mode(): "prompt" | "ios" | null {
  if (installed || matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone) return null;
  if (prompt) return "prompt";
  return isIos() ? "ios" : null;
}

// iPadOS calls itself a Mac, so it is told apart by having a touch screen.
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export const isPhoneOrTablet = () => isIos() || /android/i.test(navigator.userAgent);

/** Browsers inside other apps (Facebook, Instagram and the like) often can't add to the home screen. */
export const isInAppBrowser = () => /FBAN|FBAV|FB_IAB|Instagram|Line\//i.test(navigator.userAgent);

export function useInstall() {
  return useSyncExternalStore(subscribe, mode, () => null);
}

/** Opens the browser's install dialog. The event can only be used once. */
export async function promptInstall(): Promise<boolean> {
  const p = prompt;
  if (!p) return false;
  prompt = null;
  changed();
  await p.prompt();
  return (await p.userChoice).outcome === "accepted";
}
