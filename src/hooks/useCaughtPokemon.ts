"use client"

import { useCallback, useEffect, useState } from "react"
import { GENERATIONS } from "@/lib/generations"

// A5/B9: per-generation buckets. Key v2 = `pokewiki-caught:v2:<gen>`; the old
// global key is migrated once (non-destructive copy into every gen bucket,
// marked with :migrated). Quota + storage-event sync + export/import helpers
// (base for F7 achievements).
const V1_PREFIX = "pokewiki-caught:v2"
const LEGACY_KEY = "pokewiki-caught"
const MIGRATION_FLAG = "pokewiki-caught:v2:migrated"

const bucketKey = (gen: number) => `${V1_PREFIX}:${gen}`

function readIds(key: string): number[] {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as number[]) : []
  } catch {
    return []
  }
}

function migrateLegacy(): void {
  try {
    if (localStorage.getItem(MIGRATION_FLAG)) return
    const legacy = localStorage.getItem(LEGACY_KEY)
    if (legacy) {
      // Copy the global set into each generation bucket: the dex view filters
      // ids by generation, so per-gen counts stay correct.
      for (const g of GENERATIONS) localStorage.setItem(bucketKey(g), legacy)
      localStorage.removeItem(LEGACY_KEY)
    }
    localStorage.setItem(MIGRATION_FLAG, "1")
  } catch (e) {
    console.warn("[caught] migration failed:", e)
  }
}

export function useCaughtPokemon(gen: number) {
  const key = bucketKey(gen)
  const [caught, setCaught] = useState<Set<number>>(() => new Set())
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    migrateLegacy()
    setCaught(new Set(readIds(key)))
    setLoaded(true)
  }, [key])

  // Persist OUTSIDE the state updater (StrictMode-safe, no side effect in
  // setCaught), guarded against quota errors.
  useEffect(() => {
    if (!loaded) return
    try {
      localStorage.setItem(key, JSON.stringify([...caught]))
    } catch (e) {
      console.warn("[caught] no se pudo guardar (¿cuota llena?):", e)
    }
  }, [caught, key, loaded])

  // Sync between tabs.
  useEffect(() => {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === key) setCaught(new Set(readIds(key)))
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [key])

  const toggleCaught = useCallback((id: number) => {
    setCaught((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const resetCaught = useCallback(() => setCaught(new Set()), [])

  return { caught, toggleCaught, resetCaught, loaded }
}

/** JSON export of all buckets (base for F7 achievements backup). */
export function exportAllCaught(): Record<string, number[]> {
  const out: Record<string, number[]> = {}
  try {
    for (const g of GENERATIONS) out[String(g)] = readIds(bucketKey(g))
  } catch {
    /* private mode */
  }
  return out
}

/** Restore an export produced by exportAllCaught. */
export function importAllCaught(data: Record<string, number[]>): void {
  try {
    for (const [g, ids] of Object.entries(data)) {
      if (Array.isArray(ids)) localStorage.setItem(bucketKey(Number(g)), JSON.stringify(ids))
    }
  } catch (e) {
    console.warn("[caught] import falló:", e)
  }
}
