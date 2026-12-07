import { notFound } from "next/navigation"
import { eventoPorId } from "@/lib/datos"
import { existeEn } from "@/lib/eventos"
import { esClaveJuego } from "@/lib/juegos"

export const dynamicParams = true

export function generateStaticParams() {
  return []
}

export default async function LayoutEvento({ children, params }: {
  children: React.ReactNode; params: Promise<{ juego: string; id: string }>
}) {
  const { juego, id } = await params
  const evento = eventoPorId(id)
  if (!evento || !esClaveJuego(juego) || !existeEn(evento, juego)) notFound()
  return children
}
