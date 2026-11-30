"use client"

import { createContext, useContext, useEffect, useState } from "react"
import type { ClaveJuego } from "@/lib/juegos"

type Juegos = readonly ClaveJuego[] | null
const Contexto = createContext<{ juegos: Juegos; fijar: (j: Juegos) => void }>({ juegos: null, fijar: () => {} })

/** Guarda en qué juegos existe la página actual (`null`: en todos). */
export function DisponibleProvider({ children }: { children: React.ReactNode }) {
  const [juegos, fijar] = useState<Juegos>(null)
  return <Contexto value={{ juegos, fijar }}>{children}</Contexto>
}

export const useDisponibles = () => useContext(Contexto).juegos

/** Cada página fija aquí sus juegos; al desmontarse, el panel vuelve a ofrecerlos todos. */
export function Disponible({ juegos }: { juegos: readonly ClaveJuego[] }) {
  const { fijar } = useContext(Contexto)
  const lista = juegos.join(",")
  useEffect(() => {
    fijar(lista.split(",") as ClaveJuego[])
    return () => fijar(null)
  }, [lista, fijar])
  return null
}
