import { notFound } from "next/navigation"
import { Disponible } from "@/components/Disponible"
import { listaNacional, listaRegional } from "@/lib/capturas"
import { indicePokemon } from "@/lib/datos"
import { esClaveJuego, juego, JUEGOS, nombreJuego } from "@/lib/juegos"
import Capturas from "./Capturas"

type Props = { params: Promise<{ juego: string }> }
const todos = JUEGOS.map(({ clave }) => clave)

export const dynamicParams = false

export async function generateMetadata({ params }: Props) {
  const { juego: clave } = await params
  return esClaveJuego(clave) ? { title: `Capturas en ${nombreJuego(clave)}` } : {}
}

export default async function PaginaCapturas({ params }: Props) {
  const { juego: clave } = await params
  if (!esClaveJuego(clave)) notFound()
  const indice = indicePokemon()
  return (
    <>
      <Disponible juegos={todos} />
      <Capturas juego={clave} region={juego(clave).region}
        nacional={listaNacional(indice, clave)} regional={listaRegional(indice, clave)} />
    </>
  )
}
