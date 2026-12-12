// Browser calls to Supabase with the public key. Only public, read-only functions are called.
import { SUPABASE_KEY, SUPABASE_URL } from "../config";

export async function rpc<T>(fn: string, params: Record<string, string>, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(params),
    signal,
  });
  if (!res.ok) throw new Error(`${fn}: ${res.status}`);
  return res.json();
}
