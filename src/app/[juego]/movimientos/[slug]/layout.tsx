import { notFound } from "next/navigation"
import { fichaMovimiento } from "@/lib/datos"
import { esClaveJuego } from "@/lib/juegos"
import { existeEn } from "@/lib/pokemon"

export const dynamicParams = true

export function generateStaticParams() {
  return []
}

export default async function LayoutMovimiento({ children, params }: {
  children: React.ReactNode; params: Promise<{ juego: string; slug: string }>
}) {
  const { juego, slug } = await params
  const ficha = fichaMovimiento(slug)
  if (!ficha || !esClaveJuego(juego) || !existeEn(ficha.generacion, juego)) notFound()
  return children
}
