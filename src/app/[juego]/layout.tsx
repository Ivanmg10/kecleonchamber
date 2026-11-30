import { notFound } from "next/navigation"
import Barra from "@/components/Barra"
import { DisponibleProvider } from "@/components/Disponible"
import { esClaveJuego, JUEGOS } from "@/lib/juegos"
import s from "./layout.module.css"

export const dynamicParams = false

export function generateStaticParams() {
  return JUEGOS.map((j) => ({ juego: j.clave }))
}

export default async function LayoutJuego({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ juego: string }>
}) {
  const { juego } = await params
  if (!esClaveJuego(juego)) notFound()
  return (
    <div className={s.app} data-ed={juego}>
      <DisponibleProvider>
        <Barra juego={juego} />
        {children}
      </DisponibleProvider>
    </div>
  )
}
