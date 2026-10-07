// Small in-memory TTL cache for server-side PokeAPI fetches.
//
// Why not `unstable_cache`? It is replaced by the `use cache` directive in
// Next.js 16, and `use cache` requires enabling `cacheComponents`, which
// changes the rendering model of the whole app. For a personal wiki served by
// `next dev` / `next start`, a deterministic per-process cache keeps the exact
// previous semantics (2h revalidation) without deprecated APIs.

const DEFAULT_TTL_MS = 2 * 60 * 60 * 1000 // 2 hours, as the old revalidate: 7200

type Entry<T> = { value: T; expires: number }

export function ttlCache<TArgs extends unknown[], TReturn>(
  keyPrefix: string,
  fn: (...args: TArgs) => Promise<TReturn>,
  ttlMs: number = DEFAULT_TTL_MS
): (...args: TArgs) => Promise<TReturn> {
  const store = new Map<string, Entry<TReturn>>()
  const inflight = new Map<string, Promise<TReturn>>()

  return async (...args: TArgs): Promise<TReturn> => {
    const key = `${keyPrefix}:${JSON.stringify(args)}`
    const now = Date.now()

    const hit = store.get(key)
    if (hit && hit.expires > now) return hit.value

    // De-duplicate concurrent identical fetches (the old cache did this too).
    const pending = inflight.get(key)
    if (pending) return pending

    const promise = fn(...args)
      .then((value) => {
        store.set(key, { value, expires: Date.now() + ttlMs })
        return value
      })
      .finally(() => {
        inflight.delete(key)
      })

    inflight.set(key, promise)
    return promise
  }
}
