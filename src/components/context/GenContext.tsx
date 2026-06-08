"use client"

import { createContext, useContext, useMemo } from "react"

interface GenContextValue {
  gen: number
  disabledGens: Set<number>
}

const GenContext = createContext<GenContextValue>({
  gen: 9,
  disabledGens: new Set(),
})

export function useSelectedGen() {
  return useContext(GenContext)
}

export function GenProvider({
  gen,
  disabledGens,
  children,
}: {
  gen: number
  disabledGens?: number[]
  children: React.ReactNode
}) {
  const value = useMemo(
    () => ({ gen, disabledGens: new Set(disabledGens ?? []) }),
    [gen, disabledGens]
  )
  return <GenContext.Provider value={value}>{children}</GenContext.Provider>
}
