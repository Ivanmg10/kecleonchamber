import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Pared from "@/components/Pared"
import Portada from "@/components/Portada"
import { esClaveJuego, nombreJuego } from "@/lib/juegos"

type Props = { params: Promise<{ juego: string }> }

export const dynamicParams = false

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { juego } = await params
  return { title: esClaveJuego(juego) ? nombreJuego(juego) : undefined }
}

export default async function PortadaJuego({ params }: Props) {
  const { juego } = await params
  if (!esClaveJuego(juego)) notFound()
  return (
    <>
      <Pared juego={juego} />
      <Portada juego={juego} />
    </>
  )
}
