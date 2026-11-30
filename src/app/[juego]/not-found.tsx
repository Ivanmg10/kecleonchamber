"use client"

import { usePathname } from "next/navigation"
import NoEncontrado from "@/components/NoEncontrado"
import { juegoDeRuta } from "@/lib/rutas"

export default function NoEncontradaConJuego() {
  return <NoEncontrado juego={juegoDeRuta(usePathname()) ?? undefined} />
}
