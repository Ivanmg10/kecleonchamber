import { notFound } from "next/navigation"
import { lugaresPorSlug } from "@/lib/datos"
import { esClaveJuego } from "@/lib/juegos"

export const dynamicParams = true

export function generateStaticParams() {
  return []
}

export default async function LayoutLugar({ children, params }: {
  children: React.ReactNode; params: Promise<{ juego: string; slug: string }>
}) {
  const { juego, slug } = await params
  if (!esClaveJuego(juego) || !lugaresPorSlug().get(slug)?.juegos.includes(juego)) notFound()
  return children
}
