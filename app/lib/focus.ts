// Keyboard focus for pop-up panels (filters, search, add to playlist): when one opens, focus moves into it,
// Tab and Shift+Tab stay inside it, and when it closes focus goes back to whatever opened it.
import { useEffect, type RefObject } from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

export function useDialogFocus(open: boolean, box: RefObject<HTMLElement | null>, opts: { initial?: string } = {}) {
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const el = box.current;
    if (!el) return;
    const items = () => [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null || x === document.activeElement);
    const first = (opts.initial && el.querySelector<HTMLElement>(opts.initial)) || items()[0];
    if (!el.contains(document.activeElement)) first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const list = items();
      if (!list.length) return;
      const a = list[0], z = list[list.length - 1];
      if (!el.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
      else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      // Give focus back, unless the page moved on (a link inside was followed).
      if (opener && opener.isConnected && (!document.activeElement || document.activeElement === document.body || el.contains(document.activeElement) || !document.activeElement.isConnected)) opener.focus({ preventScroll: true });
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
}
