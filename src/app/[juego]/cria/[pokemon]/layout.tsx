import { notFound } from "next/navigation"
import { JUEGOS_CRIA } from "@/lib/cria"
import { fichaPokemon } from "@/lib/datos"
import { esClaveJuego } from "@/lib/juegos"
import { existeEn } from "@/lib/pokemon"

export const dynamicParams = true

export function generateStaticParams() {
  return []
}

export default async function LayoutCriaPokemon({ children, params }: {
  children: React.ReactNode
  params: Promise<{ juego: string; pokemon: string }>
}) {
  const { juego, pokemon } = await params
  if (!esClaveJuego(juego) || !JUEGOS_CRIA(juego)) notFound()
  const ficha = fichaPokemon(pokemon)
  if (!ficha || !existeEn(ficha.generacion, juego)) notFound()
  return children
}
