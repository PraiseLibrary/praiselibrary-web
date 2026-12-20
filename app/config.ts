// Public settings, safe in the browser. The Supabase *publishable* key is designed to be visible
// (the live Bubble site already sends it); row-level security decides what it can read.
// Never put a secret or service-role key here.
export const SUPABASE_URL = "https://ibzmbmaqdpexgcsplesk.supabase.co";
export const SUPABASE_KEY = "sb_publishable_oWXfxz7f10ZwvZXeR2THlw_JkHcfoHk";
// Google Tag Manager container (the same one the live Bubble site uses). It only loads on the real
// site, never on the preview. Set to "" to turn analytics off; the Privacy page follows this setting.
export const GTM_ID = "GTM-PZXRTKW6";
// Where the Donate page's "Give online" button goes. Empty = "Online giving isn't open yet".
export const DONATION_URL = "";
export const CONTACT = "contact@praiselibrary.com";
