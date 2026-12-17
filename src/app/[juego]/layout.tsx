import { Suspense, ViewTransition } from "react"
import { notFound } from "next/navigation"
import SaltarFicha from "@/components/SaltarFicha"
import Barra from "@/components/Barra"
import CargaNavegacion from "@/components/CargaNavegacion"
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
    <>
      <Suspense fallback={null}><CargaNavegacion /></Suspense>
      <ViewTransition key={juego} name="pagina-juego" share="auto" enter="auto" exit="auto" default="none">
        <div className={s.app}>
          <SaltarFicha />
          <EdicionEnRaiz juego={juego} />
          <DisponibleProvider>
            <MarcasProvider key={juego} juego={juego}>
              <Barra juego={juego} />
              {children}
            </MarcasProvider>
          </DisponibleProvider>
        </div>
      </ViewTransition>
    </>
  )
}
