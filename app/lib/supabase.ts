// Browser calls to Supabase with the public key. Only public, read-only functions are called.
import { SUPABASE_KEY, SUPABASE_URL } from "../config";

// The free-plan database cancels queries that wait more than 3 s when it is busy or waking up (HTTP 500).
// One retry after a short pause usually succeeds.
export async function rpc<T>(fn: string, params: Record<string, string>, signal?: AbortSignal, retries = 1): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(params),
    signal,
  });
  if (res.status >= 500 && retries > 0 && !signal?.aborted) {
    await new Promise((r) => setTimeout(r, 1200));
    return rpc<T>(fn, params, signal, retries - 1);
  }
  if (!res.ok) throw new Error(`${fn}: ${res.status}`);
  return res.json();
}
