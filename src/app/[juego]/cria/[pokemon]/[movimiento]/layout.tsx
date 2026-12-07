import { notFound } from "next/navigation"
import { JUEGOS_CRIA, tieneMovimientoHuevo } from "@/lib/cria"
import { fichaMovimiento, fichaPokemon } from "@/lib/datos"
import { esClaveJuego } from "@/lib/juegos"
import { existeEn } from "@/lib/pokemon"

export const dynamicParams = true

export function generateStaticParams() {
  return []
}

export default async function LayoutCriaMovimiento({ children, params }: {
  children: React.ReactNode
  params: Promise<{ juego: string; pokemon: string; movimiento: string }>
}) {
  const { juego, pokemon, movimiento } = await params
  if (!esClaveJuego(juego) || !JUEGOS_CRIA(juego)) notFound()
  const ficha = fichaPokemon(pokemon)
  if (!ficha || !existeEn(ficha.generacion, juego) || !tieneMovimientoHuevo(ficha, juego, movimiento)
    || !fichaMovimiento(movimiento)) notFound()
  return children
}
