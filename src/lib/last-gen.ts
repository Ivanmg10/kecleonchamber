// Server-side helper to read the last generation the user browsed.
// The cookie is WRITTEN by src/proxy.ts (cookies can only be mutated in
// proxy/route handlers, not during render) and READ by the root redirects,
// so the site "follows" the playthrough (P1 decision: remember last gen,
// fallback DEFAULT_GEN).

import { cookies } from "next/headers"
import { DEFAULT_GEN, GENERATIONS } from "./generations"

export const LAST_GEN_COOKIE = "pokewiki-last-gen"

export async function resolveLastGen(): Promise<number> {
  try {
    const store = await cookies()
    const raw = Number.parseInt(store.get(LAST_GEN_COOKIE)?.value ?? "", 10)
    if ((GENERATIONS as readonly number[]).includes(raw)) return raw
  } catch {
    // No cookie store available (e.g. static context): fall back silently.
  }
  return DEFAULT_GEN
}
