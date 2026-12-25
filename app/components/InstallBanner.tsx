import { useEffect, useState } from "react";
import { isInAppBrowser, isPhoneOrTablet, promptInstall, useInstall } from "../lib/install";
import { Mark } from "./Logo";

const KEY = "pl_install_closed"; // when the banner was last closed
const QUIET_DAYS = 30; // how long it stays away after that
const DELAY_MS = 3000; // let the page be read first

/** Phone and tablet banner offering to add the site to the home screen. The footer keeps the same offer. */
export function InstallBanner() {
  const mode = useInstall();
  const [ready, setReady] = useState(false);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (!isPhoneOrTablet() || isInAppBrowser()) return;
    try { if (Date.now() - Number(localStorage.getItem(KEY) || 0) < QUIET_DAYS * 864e5) return; } catch {}
    const t = setTimeout(() => setReady(true), DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  if (!ready || closed || !mode) return null;

  const close = () => {
    setClosed(true);
    try { localStorage.setItem(KEY, String(Date.now())); } catch {}
  };

  return (
    <aside className="a2hs" aria-label="Add to home screen">
      <Mark />
      <div className="a2hs-text">
        <strong>Add Praise Library to your home screen</strong>
        {mode === "ios"
          ? <span>Tap Share <ShareIcon /> (you may need ⋯ first), then “Add to Home Screen”.</span>
          : <span>Opens like an app, even with a weak signal.</span>}
      </div>
      {mode === "prompt" && <button type="button" className="btn primary" onClick={() => { close(); promptInstall(); }}>Add</button>}
      <button type="button" className="a2hs-x" onClick={close} aria-label="Close">×</button>
    </aside>
  );
}

function ShareIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2" />
    </svg>
  );
}
