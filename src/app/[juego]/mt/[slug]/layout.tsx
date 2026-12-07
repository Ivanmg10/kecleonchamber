import { notFound } from "next/navigation"
import { tablaMt } from "@/lib/datos"
import { esClaveJuego } from "@/lib/juegos"
import { codigoEnJuego } from "@/lib/objeto"

export const dynamicParams = true

export function generateStaticParams() {
  return []
}

export default async function LayoutMaquina({ children, params }: {
  children: React.ReactNode; params: Promise<{ juego: string; slug: string }>
}) {
  const { juego, slug } = await params
  if (!esClaveJuego(juego) || !codigoEnJuego(slug, juego, tablaMt())) notFound()
  return children
}
