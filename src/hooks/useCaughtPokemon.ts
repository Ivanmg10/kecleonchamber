"use client"

import { useState, useEffect, useCallback } from "react"

const STORAGE_KEY = "pokewiki-caught"

export function useCaughtPokemon() {
  const [caught, setCaught] = useState<Set<number>>(new Set())
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const ids = JSON.parse(stored) as number[]
        setCaught(new Set(ids))
      }
    } catch {
      //
    }
    setLoaded(true)
  }, [])

  const toggleCaught = useCallback((id: number) => {
    setCaught((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]))
      return next
    })
  }, [])

  return { caught, toggleCaught, loaded }
}
