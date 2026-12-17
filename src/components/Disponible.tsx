"use client"

import { createContext, useContext, useEffect, useState } from "react"
import type { ClaveJuego } from "@/lib/juegos"

type Disponibilidad = { juegos: readonly ClaveJuego[] | null; motivo?: string }
const inicial = { juegos: null }
const Contexto = createContext<Disponibilidad & { fijar: (valor: Disponibilidad) => void }>({
  ...inicial, fijar: () => {},
})

/** Guarda en qué juegos existe la página actual (`null`: en todos). */
export function DisponibleProvider({ children }: { children: React.ReactNode }) {
  const [estado, fijar] = useState<Disponibilidad>(inicial)
  return <Contexto value={{ ...estado, fijar }}>{children}</Contexto>
}

export const useDisponibles = () => useContext(Contexto).juegos
export const useMotivoDisponible = () => useContext(Contexto).motivo

/** Cada página fija aquí sus juegos; al desmontarse, el panel vuelve a ofrecerlos todos. */
export function Disponible({ juegos, motivo }: { juegos: readonly ClaveJuego[]; motivo?: string }) {
  const { fijar } = useContext(Contexto)
  useEffect(() => {
    fijar({ juegos, motivo })
    return () => fijar(inicial)
  }, [juegos, motivo, fijar])
  return null
}
