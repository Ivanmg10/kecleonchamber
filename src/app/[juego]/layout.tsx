import { notFound } from "next/navigation"
import Barra from "@/components/Barra"
import { DisponibleProvider } from "@/components/Disponible"
import EdicionEnRaiz from "@/components/EdicionEnRaiz"
import { MarcasProvider } from "@/components/marcas/MarcasProvider"
import { esClaveJuego, JUEGOS } from "@/lib/juegos"
import s from "./layout.module.css"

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
    <div className={s.app}>
      <EdicionEnRaiz juego={juego} />
      <DisponibleProvider>
        <MarcasProvider key={juego} juego={juego}>
          <Barra juego={juego} />
          {children}
        </MarcasProvider>
      </DisponibleProvider>
    </div>
  )
}
