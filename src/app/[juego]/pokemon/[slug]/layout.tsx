import { notFound } from "next/navigation"
import { fichaPokemon } from "@/lib/datos"
import { esClaveJuego } from "@/lib/juegos"
import { existeEn } from "@/lib/pokemon"

export const dynamicParams = true

export function generateStaticParams() {
  return []
}

export default async function LayoutPokemon({ children, params }: {
  children: React.ReactNode; params: Promise<{ juego: string; slug: string }>
}) {
  const { juego, slug } = await params
  const ficha = fichaPokemon(slug)
  if (!ficha || !esClaveJuego(juego) || !existeEn(ficha.generacion, juego)) notFound()
  return children
}
